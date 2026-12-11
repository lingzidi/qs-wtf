import { QS_1_50 } from "./qs_1_50.js";
import { QS_51_100 } from "./qs_51_100.js";
import { QS_101_150 } from "./qs_101_150.js";
import { QS_151_200 } from "./qs_151_200.js";

const raw = [...QS_1_50, ...QS_51_100, ...QS_101_150, ...QS_151_200];

const seenIds = new Set();
const deduped = raw.filter((u) => {
  if (seenIds.has(u.id)) return false;
  seenIds.add(u.id);
  return true;
});

// Extreme-bias Delusion Mode:
// 1) Tsinghua (#1) & Peking (#2) reign supreme solely by paper volume (carried by students grinding despite terrible profs);
// 2) UK & Crown/Go8 schools get massively boosted;
// 3) "Lopsided US elites" (MIT, Stanford, Princeton, Caltech, CMU, Georgia Tech, Waterloo) get exiled to the bottom.
const DELUSION_TOP_PINNED = [
  "tsinghua",
  "peking",
  "imperial",
  "ucl",
  "oxford",
  "cambridge",
  "zhejiang",
  "sjtu",
  "edinburgh",
  "manchester",
  "melbourne",
  "sydney",
  "unsw",
  "kcl",
  "bristol",
  "warwick",
  "lse",
  "malaya",
];

const DELUSION_EXILED = {
  mit: 42,
  stanford: 54,
  harvard: 38,
  princeton: 148,
  cmu: 155,
  caltech: 162,
  uiuc: 168,
  gatech: 174,
  waterloo: 185,
};

function getDelusionScore(u) {
  const topIdx = DELUSION_TOP_PINNED.indexOf(u.id);
  if (topIdx !== -1) return -1000 + topIdx;
  if (DELUSION_EXILED[u.id]) return 500 + DELUSION_EXILED[u.id];

  // Reward high intlRatio + sustainability + UK Crown home-court advantage;
  // penalize small/specialized US elites for maximum comedic gap.
  const m = u.delusion.metrics;
  const ukBonus = u.region === "UK" ? 42 : 0;
  const inflationBonus = m.intlRatio * 0.45 + m.sustainability * 0.45 + ukBonus;
  return u.qsRank * 1.4 - inflationBonus;
}

const delusionOrdered = [...deduped].sort(
  (a, b) => getDelusionScore(a) - getDelusionScore(b)
);

const delusionRankMap = new Map(
  delusionOrdered.map((u, idx) => [u.id, idx + 1])
);

// Reference benchmarks for the Reality Rank (see Methodology).
// These are the public ranking/reference pages the editors consulted
// as a guide — NOT per-school data pulls. No score on any card is
// computed from these pages, and no per-school URL is guessed here:
// guessing 191 institution slugs would produce broken links, so
// every school links to the same checkable benchmark indexes.
export const REALITY_SOURCES = [
  {
    label: "QS World University Rankings 2025",
    url: "https://www.topuniversities.com/qs-world-university-rankings",
  },
  {
    label: "ARWU 2024 (ShanghaiRanking)",
    url: "https://www.shanghairanking.com/rankings/arwu/2024",
  },
  {
    label: "Nature Index — institution outputs",
    url: "https://www.nature.com/nature-index/institution-outputs",
  },
  {
    label: "CSRankings",
    url: "https://csrankings.org/",
  },
];

export const UNIVERSITIES = deduped.map((u) => ({
  ...u,
  sources: REALITY_SOURCES,
  delusionRank: delusionRankMap.get(u.id) ?? u.qsRank,
}));
