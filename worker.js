// qs.wtf Cloudflare Worker — Community Participation & Fairness API
// Serves static assets from ./dist via env.ASSETS and handles /api/* with D1.
//
// Secrets / env vars (set via `wrangler secret put`):
//   ADMIN_TOKEN          — required for /api/admin/* moderation endpoints
//   IP_HASH_SALT         — optional salt for hashing visitor IPs (never stored raw)
//   CHALLENGE_SECRET     — optional HMAC key for built-in anti-bot math challenge
//   TURNSTILE_SITE_KEY   — optional Cloudflare Turnstile site key (upgrades captcha)
//   TURNSTILE_SECRET_KEY — optional Cloudflare Turnstile secret key

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

const VALID_METRICS = new Set(["roi", "researchRigor", "jobMarket", "mentalHealth", "general"]);
const UNI_ID_RE = /^[a-z0-9_-]{2,40}$/;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function getClientIp(request) {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "127.0.0.1"
  );
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSign(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function cleanText(val, maxLen) {
  return String(val ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function validateHttpUrl(raw) {
  const s = cleanText(raw, 500);
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

async function checkRateLimit(db, key, maxHits, windowSec) {
  const now = Math.floor(Date.now() / 1000);
  const row = await db.prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?").bind(key).first();
  if (!row || row.reset_at <= now) {
    await db
      .prepare(
        "INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at",
      )
      .bind(key, now + windowSec)
      .run();
    return { ok: true, remaining: maxHits - 1, retryAfter: 0 };
  }
  if (row.count >= maxHits) {
    return { ok: false, remaining: 0, retryAfter: Math.max(1, row.reset_at - now) };
  }
  await db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").bind(key).run();
  return { ok: true, remaining: maxHits - row.count - 1, retryAfter: 0 };
}

function challengeSecret(env) {
  return env.CHALLENGE_SECRET || env.IP_HASH_SALT || "qs-wtf-challenge-fallback-v1";
}

async function createChallenge(env) {
  if (env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY) {
    return { mode: "turnstile", siteKey: env.TURNSTILE_SITE_KEY };
  }
  const a = 2 + Math.floor(Math.random() * 11);
  const b = 2 + Math.floor(Math.random() * 11);
  const exp = Math.floor(Date.now() / 1000) + 600;
  const payload = `${a + b}.${exp}`;
  const sig = await hmacSign(challengeSecret(env), payload);
  return {
    mode: "math",
    question: `${a} + ${b} = ?`,
    token: `${payload}.${sig}`,
  };
}

async function verifyCaptcha(env, body, ip) {
  // Honeypot field: bots fill hidden inputs, humans leave them blank.
  if (body?.website || body?.hp) {
    return { ok: false, error: "Spam detected" };
  }
  if (env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY) {
    const token = String(body?.turnstileToken || "");
    if (!token) return { ok: false, error: "Please complete the verification challenge." };
    const form = new URLSearchParams();
    form.set("secret", env.TURNSTILE_SECRET_KEY);
    form.set("response", token);
    form.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
    });
    const out = await res.json().catch(() => ({}));
    if (!out.success) return { ok: false, error: "Verification failed. Please retry." };
    return { ok: true };
  }
  // Built-in HMAC-signed math challenge fallback
  const token = String(body?.challengeToken || "");
  const answer = String(body?.challengeAnswer ?? "").trim();
  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, error: "Verification challenge missing or expired." };
  const [expectedAns, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return { ok: false, error: "Challenge expired. Please refresh and try again." };
  }
  const expectedSig = await hmacSign(challengeSecret(env), `${expectedAns}.${expStr}`);
  if (!timingSafeEqual(sig, expectedSig)) {
    return { ok: false, error: "Invalid challenge token." };
  }
  if (answer !== expectedAns) {
    return { ok: false, error: "Wrong verification answer. Please try again." };
  }
  return { ok: true };
}

async function computeMedianColumn(db, col, count) {
  if (count === 0) return null;
  const offset = Math.floor((count - 1) / 2);
  const limit = count % 2 === 1 ? 1 : 2;
  const { results } = await db
    .prepare(`SELECT ${col} AS v FROM weight_votes ORDER BY ${col} ASC LIMIT ? OFFSET ?`)
    .bind(limit, offset)
    .all();
  if (!results?.length) return null;
  if (results.length === 1) return Math.round(results[0].v);
  return Math.round((results[0].v + results[1].v) / 2);
}

async function getWeightSummary(db) {
  const meta = await db
    .prepare("SELECT COUNT(*) AS cnt, MAX(created_at) AS latest FROM weight_votes")
    .first();
  const count = Number(meta?.cnt || 0);
  if (count === 0) {
    return { count: 0, median: null, updatedAt: null };
  }
  const [vibes, whales, pdfs, outcomes] = await Promise.all([
    computeMedianColumn(db, "vibes", count),
    computeMedianColumn(db, "whales", count),
    computeMedianColumn(db, "pdfs", count),
    computeMedianColumn(db, "outcomes", count),
  ]);
  return {
    count,
    median: { vibes, whales, pdfs, outcomes },
    updatedAt: meta?.latest || null,
  };
}

function requireAdmin(request, env) {
  const secret = env.ADMIN_TOKEN;
  if (!secret) return { ok: false, status: 503, error: "ADMIN_TOKEN is not configured on this Worker." };
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || !timingSafeEqual(token, secret)) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true };
}

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // Health & captcha challenge work even before D1 is bound
  if (method === "GET" && path === "/api/challenge") {
    return json(await createChallenge(env));
  }

  if (!env.DB) {
    return json(
      { error: "Community database (D1) is not bound yet.", code: "NO_DB" },
      503,
    );
  }

  const ip = getClientIp(request);
  const ipHash = await sha256Hex(`${ip}:${env.IP_HASH_SALT || "qs-wtf-salt-v1"}`);

  // --- 1. Public Weight Voting ---
  if (method === "GET" && path === "/api/weights") {
    const summary = await getWeightSummary(env.DB);
    return json(summary, 200, { "cache-control": "public, max-age=15" });
  }

  if (method === "POST" && path === "/api/weights") {
    const body = await parseJsonBody(request);
    if (!body) return json({ error: "Invalid JSON body" }, 400);
    const cap = await verifyCaptcha(env, body, ip);
    if (!cap.ok) return json({ error: cap.error }, 400);

    const rl = await checkRateLimit(env.DB, `weight:${ipHash}`, 5, 86400);
    if (!rl.ok) {
      return json(
        { error: "Rate limit reached: max 5 weight submissions per 24 hours." },
        429,
        { "retry-after": String(rl.retryAfter) },
      );
    }

    const keys = ["vibes", "whales", "pdfs", "outcomes"];
    const vals = {};
    for (const k of keys) {
      const n = Number(body[k]);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        return json({ error: `Invalid weight for ${k} (must be 0-100).` }, 400);
      }
      vals[k] = Math.round(n);
    }

    await env.DB
      .prepare("INSERT INTO weight_votes (vibes, whales, pdfs, outcomes, ip_hash) VALUES (?, ?, ?, ?, ?)")
      .bind(vals.vibes, vals.whales, vals.pdfs, vals.outcomes, ipHash)
      .run();

    const summary = await getWeightSummary(env.DB);
    return json({ ok: true, ...summary }, 201);
  }

  // --- 2. Head-to-Head School Duel (Elo) ---
  if (method === "GET" && path === "/api/duel/leaderboard") {
    const [{ results }, meta] = await Promise.all([
      env.DB
        .prepare("SELECT uni_id, elo, wins, losses, matches FROM duel_ratings ORDER BY elo DESC, matches DESC")
        .all(),
      env.DB.prepare("SELECT COUNT(*) AS cnt FROM duel_votes").first(),
    ]);
    return json(
      {
        totalVotes: Number(meta?.cnt || 0),
        ratings: (results || []).map((r) => ({
          uniId: r.uni_id,
          elo: Math.round(r.elo),
          wins: r.wins,
          losses: r.losses,
          matches: r.matches,
        })),
      },
      200,
      { "cache-control": "public, max-age=10" },
    );
  }

  if (method === "POST" && path === "/api/duel/vote") {
    const body = await parseJsonBody(request);
    if (!body) return json({ error: "Invalid JSON body" }, 400);
    if (body.website || body.hp) return json({ error: "Spam detected" }, 400);

    const winnerId = cleanText(body.winnerId, 40).toLowerCase();
    const loserId = cleanText(body.loserId, 40).toLowerCase();
    if (!UNI_ID_RE.test(winnerId) || !UNI_ID_RE.test(loserId) || winnerId === loserId) {
      return json({ error: "Invalid school pair." }, 400);
    }

    const rl = await checkRateLimit(env.DB, `duel:${ipHash}`, 80, 3600);
    if (!rl.ok) {
      return json(
        { error: "You've voted a lot! Please take a short break before more duels." },
        429,
        { "retry-after": String(rl.retryAfter) },
      );
    }

    const [wRow, lRow] = await Promise.all([
      env.DB.prepare("SELECT elo, wins, losses, matches FROM duel_ratings WHERE uni_id = ?").bind(winnerId).first(),
      env.DB.prepare("SELECT elo, wins, losses, matches FROM duel_ratings WHERE uni_id = ?").bind(loserId).first(),
    ]);

    const wElo = wRow ? Number(wRow.elo) : 1500;
    const lElo = lRow ? Number(lRow.elo) : 1500;
    const K = 24;
    const expectedW = 1 / (1 + Math.pow(10, (lElo - wElo) / 400));
    const delta = K * (1 - expectedW);
    const nextWElo = wElo + delta;
    const nextLElo = lElo - delta;

    await env.DB.batch([
      env.DB
        .prepare(
          `INSERT INTO duel_ratings (uni_id, elo, wins, losses, matches, updated_at)
           VALUES (?, ?, 1, 0, 1, datetime('now'))
           ON CONFLICT(uni_id) DO UPDATE SET
             elo = excluded.elo,
             wins = wins + 1,
             matches = matches + 1,
             updated_at = datetime('now')`,
        )
        .bind(winnerId, nextWElo),
      env.DB
        .prepare(
          `INSERT INTO duel_ratings (uni_id, elo, wins, losses, matches, updated_at)
           VALUES (?, ?, 0, 1, 1, datetime('now'))
           ON CONFLICT(uni_id) DO UPDATE SET
             elo = excluded.elo,
             losses = losses + 1,
             matches = matches + 1,
             updated_at = datetime('now')`,
        )
        .bind(loserId, nextLElo),
      env.DB
        .prepare("INSERT INTO duel_votes (winner_id, loser_id, ip_hash) VALUES (?, ?, ?)")
        .bind(winnerId, loserId, ipHash),
    ]);

    return json({
      ok: true,
      delta: Math.round(delta),
      winner: { uniId: winnerId, elo: Math.round(nextWElo) },
      loser: { uniId: loserId, elo: Math.round(nextLElo) },
    });
  }

  // --- 3 & 4. Per-University Community Data (Approved Comments + Verified Evidence + Elo) ---
  const uniMatch = path.match(/^\/api\/universities\/([a-z0-9_-]{2,40})\/(community|comments|evidence)$/);
  if (uniMatch) {
    const [, uniId, resource] = uniMatch;

    if (method === "GET" && resource === "community") {
      const [commentsRes, evidenceRes, duelRow] = await Promise.all([
        env.DB
          .prepare(
            "SELECT id, author_name, body, source_url, created_at FROM comments WHERE uni_id = ? AND status = 'approved' ORDER BY created_at DESC LIMIT 100",
          )
          .bind(uniId)
          .all(),
        env.DB
          .prepare(
            "SELECT id, metric_key, claim, source_url, submitter_name, admin_note, reviewed_at, created_at FROM evidence_submissions WHERE uni_id = ? AND status = 'approved' ORDER BY reviewed_at DESC, created_at DESC LIMIT 50",
          )
          .bind(uniId)
          .all(),
        env.DB
          .prepare("SELECT elo, wins, losses, matches FROM duel_ratings WHERE uni_id = ?")
          .bind(uniId)
          .first(),
      ]);
      return json({
        uniId,
        comments: commentsRes.results || [],
        evidence: evidenceRes.results || [],
        duel: duelRow
          ? {
              elo: Math.round(duelRow.elo),
              wins: duelRow.wins,
              losses: duelRow.losses,
              matches: duelRow.matches,
            }
          : null,
      });
    }

    if (method === "POST" && resource === "comments") {
      const body = await parseJsonBody(request);
      if (!body) return json({ error: "Invalid JSON body" }, 400);
      const cap = await verifyCaptcha(env, body, ip);
      if (!cap.ok) return json({ error: cap.error }, 400);

      const rl = await checkRateLimit(env.DB, `comment:${ipHash}`, 5, 3600);
      if (!rl.ok) {
        return json(
          { error: "Rate limit reached: max 5 comments per hour." },
          429,
          { "retry-after": String(rl.retryAfter) },
        );
      }

      const authorName = cleanText(body.authorName, 40);
      const text = cleanText(body.body, 1200);
      const sourceUrl = validateHttpUrl(body.sourceUrl);

      if (authorName.length < 1) return json({ error: "Please enter a display name." }, 400);
      if (text.length < 8) return json({ error: "Comment must be at least 8 characters." }, 400);
      if (sourceUrl === null) return json({ error: "Source URL must start with http:// or https://." }, 400);

      await env.DB
        .prepare(
          "INSERT INTO comments (uni_id, author_name, body, source_url, status, ip_hash) VALUES (?, ?, ?, ?, 'pending', ?)",
        )
        .bind(uniId, authorName, text, sourceUrl, ipHash)
        .run();

      return json({ ok: true, status: "pending" }, 201);
    }

    if (method === "POST" && resource === "evidence") {
      const body = await parseJsonBody(request);
      if (!body) return json({ error: "Invalid JSON body" }, 400);
      const cap = await verifyCaptcha(env, body, ip);
      if (!cap.ok) return json({ error: cap.error }, 400);

      const rl = await checkRateLimit(env.DB, `evidence:${ipHash}`, 5, 3600);
      if (!rl.ok) {
        return json(
          { error: "Rate limit reached: max 5 evidence submissions per hour." },
          429,
          { "retry-after": String(rl.retryAfter) },
        );
      }

      const metricKey = cleanText(body.metricKey, 30);
      const claim = cleanText(body.claim, 600);
      const sourceUrl = validateHttpUrl(body.sourceUrl);
      const submitterName = cleanText(body.submitterName, 40);

      if (!VALID_METRICS.has(metricKey)) return json({ error: "Invalid metric category." }, 400);
      if (claim.length < 10) return json({ error: "Please describe the evidence (at least 10 characters)." }, 400);
      if (!sourceUrl) return json({ error: "A valid https:// or http:// source link is required." }, 400);

      await env.DB
        .prepare(
          "INSERT INTO evidence_submissions (uni_id, metric_key, claim, source_url, submitter_name, status, ip_hash) VALUES (?, ?, ?, ?, ?, 'pending', ?)",
        )
        .bind(uniId, metricKey, claim, sourceUrl, submitterName, ipHash)
        .run();

      return json({ ok: true, status: "pending" }, 201);
    }
  }

  // --- 5. Admin Moderation API (pre-moderation queue) ---
  if (path.startsWith("/api/admin/")) {
    const auth = requireAdmin(request, env);
    if (!auth.ok) return json({ error: auth.error }, auth.status);

    if (method === "GET" && path === "/api/admin/queue") {
      const [pendingComments, pendingEvidence, stats] = await Promise.all([
        env.DB
          .prepare(
            "SELECT id, uni_id, author_name, body, source_url, created_at FROM comments WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100",
          )
          .all(),
        env.DB
          .prepare(
            "SELECT id, uni_id, metric_key, claim, source_url, submitter_name, created_at FROM evidence_submissions WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100",
          )
          .all(),
        env.DB
          .prepare(
            `SELECT
              (SELECT COUNT(*) FROM weight_votes) AS weightVotes,
              (SELECT COUNT(*) FROM duel_votes) AS duelVotes,
              (SELECT COUNT(*) FROM comments WHERE status = 'approved') AS approvedComments,
              (SELECT COUNT(*) FROM evidence_submissions WHERE status = 'approved') AS approvedEvidence`,
          )
          .first(),
      ]);
      return json({
        comments: pendingComments.results || [],
        evidence: pendingEvidence.results || [],
        stats: stats || {},
      });
    }

    const modMatch = path.match(/^\/api\/admin\/(comments|evidence)\/(\d+)$/);
    if (method === "POST" && modMatch) {
      const [, kind, idStr] = modMatch;
      const id = Number(idStr);
      const body = await parseJsonBody(request);
      const action = body?.action;
      if (action !== "approve" && action !== "reject") {
        return json({ error: "Action must be 'approve' or 'reject'." }, 400);
      }
      const nextStatus = action === "approve" ? "approved" : "rejected";
      if (kind === "comments") {
        await env.DB
          .prepare("UPDATE comments SET status = ?, reviewed_at = datetime('now') WHERE id = ?")
          .bind(nextStatus, id)
          .run();
      } else {
        const note = cleanText(body?.adminNote, 300);
        await env.DB
          .prepare(
            "UPDATE evidence_submissions SET status = ?, admin_note = ?, reviewed_at = datetime('now') WHERE id = ?",
          )
          .bind(nextStatus, note, id)
          .run();
      }
      return json({ ok: true, id, status: nextStatus });
    }
  }

  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env);
      } catch (err) {
        return json({ error: err?.message || "Internal server error" }, 500);
      }
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  },
};
