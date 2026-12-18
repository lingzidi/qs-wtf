// Frontend client for qs.wtf Cloudflare Worker + D1 API.
// All endpoints fail gracefully when running static-only without D1.

async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.code || "";
    throw err;
  }
  return data;
}

export function getChallenge() {
  return apiFetch("/api/challenge", { method: "GET" });
}

export function getCommunityWeights() {
  return apiFetch("/api/weights", { method: "GET" });
}

export function submitCommunityWeights(payload) {
  return apiFetch("/api/weights", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getDuelLeaderboard() {
  return apiFetch("/api/duel/leaderboard", { method: "GET" });
}

export function submitDuelVote(winnerId, loserId) {
  return apiFetch("/api/duel/vote", {
    method: "POST",
    body: JSON.stringify({ winnerId, loserId }),
  });
}

export function getUniversityCommunity(uniId) {
  return apiFetch(`/api/universities/${encodeURIComponent(uniId)}/community`, {
    method: "GET",
  });
}

export function submitUniversityComment(uniId, payload) {
  return apiFetch(`/api/universities/${encodeURIComponent(uniId)}/comments`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function submitUniversityEvidence(uniId, payload) {
  return apiFetch(`/api/universities/${encodeURIComponent(uniId)}/evidence`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getAdminQueue(token) {
  return apiFetch("/api/admin/queue", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function moderateItem(token, kind, id, action, adminNote = "") {
  return apiFetch(`/api/admin/${kind}/${id}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action, adminNote }),
  });
}
