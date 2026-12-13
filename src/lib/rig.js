// Rig-your-own-ranking simulator math.
//
// The formula is real; the inputs are not official data. Each school's
// four simulator components are a public mapping of the eight editorial
// 0–100 scores already shown on its card (see Methodology):
//
//   vibes    = avg(delusion.metrics.academicRep, delusion.metrics.employerRep)
//   whales   = delusion.metrics.intlRatio
//   pdfs     = delusion.metrics.sustainability
//   outcomes = avg(reality.metrics.roi, reality.metrics.researchRigor,
//                  reality.metrics.jobMarket)
//
// mentalHealth is deliberately excluded — sanity is not a ranking input,
// however QS-adjacent that would be. The main Reality Rank is editorial
// opinion and is never touched by anything in this file.
import { UNIVERSITIES } from "../data/universities.js";

export const RIG_KEYS = ["vibes", "whales", "pdfs", "outcomes"];

export const SIM_PRESETS = {
  qs: { vibes: 45, whales: 25, pdfs: 20, outcomes: 10 },
  go8: { vibes: 35, whales: 70, pdfs: 65, outcomes: 5 },
  reality: { vibes: 5, whales: 5, pdfs: 5, outcomes: 85 },
  chaos: { vibes: 95, whales: 80, pdfs: 70, outcomes: 0 },
};

const COMPONENTS = new Map(
  UNIVERSITIES.map((u) => [
    u.id,
    {
      vibes: (u.delusion.metrics.academicRep + u.delusion.metrics.employerRep) / 2,
      whales: u.delusion.metrics.intlRatio,
      pdfs: u.delusion.metrics.sustainability,
      outcomes:
        (u.reality.metrics.roi +
          u.reality.metrics.researchRigor +
          u.reality.metrics.jobMarket) /
        3,
    },
  ]),
);

export function rigComponents(id) {
  return COMPONENTS.get(id);
}

// weights: {vibes, whales, pdfs, outcomes} each 0–100, normalised here.
// All-zero weights fall back to equal quarters (and the UI says so).
export function computeRigged(universities, weights) {
  const rawTotal = RIG_KEYS.reduce((s, k) => s + Math.max(0, weights[k] || 0), 0);
  const equal = rawTotal === 0;
  const w = {};
  for (const k of RIG_KEYS) {
    w[k] = equal ? 0.25 : Math.max(0, weights[k] || 0) / rawTotal;
  }
  const scored = universities.map((uni) => {
    const c = COMPONENTS.get(uni.id);
    const score = RIG_KEYS.reduce((s, k) => s + w[k] * c[k], 0);
    return { uni, score };
  });
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.uni.realityRank - b.uni.realityRank ||
      a.uni.id.localeCompare(b.uni.id),
  );
  const ranked = scored.map((row, i) => ({ ...row, rigRank: i + 1 }));
  const top10 = ranked.slice(0, 10);
  const qsTop10 = new Set(
    [...universities].sort((a, b) => a.qsRank - b.qsRank).slice(0, 10).map((u) => u.id),
  );
  const realityTop10 = new Set(
    [...universities]
      .sort((a, b) => a.realityRank - b.realityRank)
      .slice(0, 10)
      .map((u) => u.id),
  );
  let climber = ranked[0];
  let faller = ranked[0];
  for (const row of ranked) {
    if (row.uni.qsRank - row.rigRank > climber.uni.qsRank - climber.rigRank) climber = row;
    if (row.uni.qsRank - row.rigRank < faller.uni.qsRank - faller.rigRank) faller = row;
  }
  return {
    ranked,
    top10,
    equalWeights: equal,
    normalized: w,
    overlapQs: top10.filter((r) => qsTop10.has(r.uni.id)).length,
    overlapReality: top10.filter((r) => realityTop10.has(r.uni.id)).length,
    climber,
    faller,
  };
}

// ?rig=v,w,p,o — shareable recipe. Lives in the query string so it can
// coexist with the #uni=<id> deep-link hash.
export function parseRigParam(search) {
  try {
    const raw = new URLSearchParams(search).get("rig");
    if (!raw) return null;
    const parts = raw.split(",").map((n) => Number(n));
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
    const weights = {};
    RIG_KEYS.forEach((k, i) => {
      weights[k] = Math.min(100, Math.max(0, Math.round(parts[i])));
    });
    return weights;
  } catch {
    return null;
  }
}

export function formatRigParam(weights) {
  return RIG_KEYS.map((k) => Math.round(weights[k])).join(",");
}
