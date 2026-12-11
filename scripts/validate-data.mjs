// Data validation: Reality Ranks must be unique and sequential 1–191.
// Old bug: the shipped data had 48 duplicated Reality Ranks, 70 missing
// ranks and 14 ranks above 191 (up to 340) — Berkeley and CMU both sat
// at #9. Run with `npm run validate`; `npm run build` runs it first.
import { UNIVERSITIES } from "../src/data/universities.js";

const fail = (msg) => {
  console.error(`DATA VALIDATION FAILED: ${msg}`);
  process.exitCode = 1;
};

if (UNIVERSITIES.length !== 191) {
  fail(`expected 191 universities, got ${UNIVERSITIES.length}`);
}

const reality = UNIVERSITIES.map((u) => u.realityRank);
const realitySet = new Set(reality);
if (realitySet.size !== 191) {
  const dup = reality.filter((r, i) => reality.indexOf(r) !== i);
  fail(`Reality Ranks not unique: duplicates ${[...new Set(dup)].join(", ")}`);
}
for (let i = 1; i <= 191; i++) {
  if (!realitySet.has(i)) fail(`Reality Rank ${i} is missing`);
}
if (reality.some((r) => r < 1 || r > 191)) {
  fail(`Reality Rank out of 1–191: ${reality.filter((r) => r < 1 || r > 191).join(", ")}`);
}

const delusion = UNIVERSITIES.map((u) => u.delusionRank);
if (new Set(delusion).size !== 191 || delusion.some((r) => r < 1 || r > 191)) {
  fail("Delusion Ranks must also be unique 1–191");
}

const qs = UNIVERSITIES.map((u) => u.qsRank);
if (qs.some((r) => r < 1 || r > 200)) {
  fail(`QS Rank out of 1–200: ${qs.filter((r) => r < 1 || r > 200).join(", ")}`);
}
// Note: QS Ranks are NOT required to be unique — real QS uses tied
// ranks (e.g. =133), so duplicates there are legitimate.

const ids = UNIVERSITIES.map((u) => u.id);
if (new Set(ids).size !== ids.length) fail("Duplicate university ids");

for (const u of UNIVERSITIES) {
  for (const [mode, m] of [
    ["reality", u.reality?.metrics],
    ["delusion", u.delusion?.metrics],
  ]) {
    if (!m) {
      fail(`${u.id}: missing ${mode} metrics`);
      continue;
    }
    for (const [k, v] of Object.entries(m)) {
      if (typeof v !== "number" || v < 0 || v > 100) {
        fail(`${u.id}: ${mode} metric ${k} = ${v} (expected 0–100)`);
      }
    }
  }
}

if (process.exitCode) {
  console.error("Fix the data files, then re-run.");
} else {
  console.log(
    "Data validation passed: 191 universities, Reality Ranks unique 1–191, Delusion Ranks unique 1–191, QS Ranks in 1–200, all metrics 0–100.",
  );
}
