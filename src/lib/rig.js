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
  research: { vibes: 30, whales: 0, pdfs: 0, outcomes: 70 },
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

// Mean and population SD per component across the full dataset, used when
// Z-score standardization is enabled so high-variance factors don't dominate.
export const COMPONENT_STATS = (() => {
  const stats = {};
  const vals = [...COMPONENTS.values()];
  const n = vals.length || 1;
  for (const k of RIG_KEYS) {
    const mean = vals.reduce((s, c) => s + c[k], 0) / n;
    const variance = vals.reduce((s, c) => s + (c[k] - mean) ** 2, 0) / n;
    stats[k] = { mean, std: Math.sqrt(variance) || 1 };
  }
  return stats;
})();

export function rigComponents(id) {
  return COMPONENTS.get(id);
}

// weights: {vibes, whales, pdfs, outcomes} each 0–100, normalised here.
// All-zero weights fall back to equal quarters (and the UI says so).
// options.standardize = true applies Z-score standardization per factor before
// weighting (mean 0, SD 1) so factors with wider variance don't dominate.
export function computeRigged(universities, weights, { standardize = false } = {}) {
  const rawTotal = RIG_KEYS.reduce((s, k) => s + Math.max(0, weights[k] || 0), 0);
  const equal = rawTotal === 0;
  const w = {};
  for (const k of RIG_KEYS) {
    w[k] = equal ? 0.25 : Math.max(0, weights[k] || 0) / rawTotal;
  }
  const scored = universities.map((uni) => {
    const c = COMPONENTS.get(uni.id);
    const score = RIG_KEYS.reduce((s, k) => {
      const val = standardize
        ? (c[k] - COMPONENT_STATS[k].mean) / COMPONENT_STATS[k].std
        : c[k];
      return s + w[k] * val;
    }, 0);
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

// Rank sensitivity analysis across weighting regimes.
// Shows how much each school's rank moves when weights shift — turning
// a "black-box number" into a transparent sensitivity range + per-factor delta.
const SENSITIVITY_REGIMES = {
  qs: SIM_PRESETS.qs,
  go8: SIM_PRESETS.go8,
  reality: SIM_PRESETS.reality,
  chaos: SIM_PRESETS.chaos,
  onlyVibes: { vibes: 100, whales: 0, pdfs: 0, outcomes: 0 },
  onlyWhales: { vibes: 0, whales: 100, pdfs: 0, outcomes: 0 },
  onlyPdfs: { vibes: 0, whales: 0, pdfs: 100, outcomes: 0 },
  onlyOutcomes: { vibes: 0, whales: 0, pdfs: 0, outcomes: 100 },
};

const BALANCED_WEIGHTS = { vibes: 25, whales: 25, pdfs: 25, outcomes: 25 };

let cachedSensitivity = null;

function rankMapFor(universities, weights) {
  const { ranked } = computeRigged(universities, weights);
  const map = new Map();
  for (const row of ranked) map.set(row.uni.id, row.rigRank);
  return map;
}

export function getSensitivityMap(universities = UNIVERSITIES) {
  if (cachedSensitivity && universities.length === cachedSensitivity.size) {
    return cachedSensitivity;
  }
  const regimeMaps = {};
  for (const [name, w] of Object.entries(SENSITIVITY_REGIMES)) {
    regimeMaps[name] = rankMapFor(universities, w);
  }
  const baseMap = rankMapFor(universities, BALANCED_WEIGHTS);
  const boostedMaps = {};
  for (const k of RIG_KEYS) {
    const w = { ...BALANCED_WEIGHTS, [k]: 60 };
    boostedMaps[k] = rankMapFor(universities, w);
  }

  const out = new Map();
  for (const u of universities) {
    let minRank = Infinity;
    let maxRank = -Infinity;
    let bestRegime = "reality";
    let worstRegime = "chaos";
    for (const [name, rMap] of Object.entries(regimeMaps)) {
      const r = rMap.get(u.id);
      if (r < minRank) {
        minRank = r;
        bestRegime = name;
      }
      if (r > maxRank) {
        maxRank = r;
        worstRegime = name;
      }
    }
    const spread = maxRank - minRank;
    const baseRank = baseMap.get(u.id);
    const impacts = {};
    for (const k of RIG_KEYS) {
      // Positive = school climbs when this factor gets more weight
      impacts[k] = baseRank - boostedMaps[k].get(u.id);
    }
    out.set(u.id, {
      minRank,
      maxRank,
      bestRegime,
      worstRegime,
      spread,
      level: spread <= 20 ? "stable" : spread <= 60 ? "moderate" : "volatile",
      baseRank,
      impacts,
      presetRanks: {
        qs: regimeMaps.qs.get(u.id),
        go8: regimeMaps.go8.get(u.id),
        reality: regimeMaps.reality.get(u.id),
        chaos: regimeMaps.chaos.get(u.id),
      },
    });
  }
  cachedSensitivity = out;
  return out;
}

export function getSchoolSensitivity(id) {
  return getSensitivityMap(UNIVERSITIES).get(id) || null;
}
