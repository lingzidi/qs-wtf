
// Relevance-ranked search.
// Old bug (App.jsx): a flat `.includes()` OR across name, shortName,
// country, reality headline/roast and delusion headline — so "sydney"
// matched UTS, Macquarie, Auckland … via roast text, and "the" matched
// almost all 191 schools, with no ranking, no reason and no highlight.
// New: score each field, rank by score, return the match reason + the
// field that matched so the UI can highlight it.
const norm = (s) => (s || "").toLowerCase();

function scoreField(value, q) {
  const v = norm(value);
  if (!v || !q) return 0;
  if (v === q) return 100;
  if (v.startsWith(q)) return 90;
  if (v.includes(q)) return 70;
  return 0;
}

export function searchUniversities(list, rawQuery) {
  const q = (rawQuery || "").trim().toLowerCase();
  if (!q) return list.map((u) => ({ uni: u, score: 0, reason: "", field: "" }));
  // A lone stopword ("the", "university", …) matches nearly every
  // school and tells the user nothing — return no results so the
  // empty state can say so, instead of a 147-row wall of noise.
  const STOPWORDS = new Set([
    "the", "and", "of", "for", "a", "an",
    "university", "college", "school", "institute",
  ]);
  if (STOPWORDS.has(q)) return [];
  const scored = [];
  for (const u of list) {
    let best = { score: 0, reason: "", field: "" };
    const consider = (score, reason, field) => {
      if (score > best.score) best = { score, reason, field };
    };
    // Exact / prefix name match wins.
    consider(scoreField(u.name, q), "Name match", "name");
    consider(scoreField(u.shortName, q), "Short name match", "shortName");
    // Short-name exact (e.g. "MIT", "USYD", "CMU") is a name match.
    if (norm(u.shortName) === q) consider(100, "Short name match", "shortName");
    // Country is a real filter, but ranks below any name hit.
    consider(scoreField(u.country, q) * 0.6, "Country match", "country");
    // Roast / headline text only counts as a weak substring hit, and
    // only on whole-word-ish boundaries so "the" / "and" don't win.
    const inText = (text) => {
      const v = norm(text);
      if (!v.includes(q)) return 0;
      // Single short words are too broad to count as a text hit.
      if (q.length <= 3 && !v.split(/[^a-z0-9]+/).includes(q)) return 0;
      return 30;
    };
    consider(inText(u.reality?.headline), "Headline match", "reality.headline");
    consider(inText(u.reality?.roast), "Roast match", "reality.roast");
    consider(inText(u.delusion?.headline), "Delusion headline match", "delusion.headline");
    if (best.score > 0) scored.push({ uni: u, ...best });
  }
  scored.sort((a, b) => b.score - a.score || a.uni.qsRank - b.uni.qsRank);
  return scored;
}

// Escape a query for use in a RegExp (highlighting).
export function highlightParts(text, query) {
  const q = (query || "").trim();
  if (!q || !text) return [{ text, hit: false }];
  const esc = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${esc})`, "ig");
  return String(text)
    .split(re)
    .filter((p) => p !== "")
    .map((p) => ({ text: p, hit: p.toLowerCase() === q.toLowerCase() }));
}
