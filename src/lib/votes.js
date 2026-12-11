// Persistent voting — honest version.
// Votes start at 0. There is no seed tally: the old code presented
// uni.karma as "Dead Accurate" votes and round(karma * 0.18) as
// "Pure Copium" votes, which were invented starting numbers, not
// real votes. Every click now adds/removes exactly one vote, stored
// in localStorage under qswtf_votes_v2, so counts are only ever
// the current browser's own votes — never a global tally and never
// a fabricated starting count. Old stored values (0/1 per side)
// still load fine under this scheme.
const KEY = "qswtf_votes_v2";

export function seedCounts() {
  return { accurate: 0, copium: 0 };
}

export function loadVotes() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

export function saveVotes(votes) {
  try {
    localStorage.setItem(KEY, JSON.stringify(votes));
  } catch {
    // Private mode / full storage: votes just don't persist.
  }
}

// votes: { [uniId]: { accurate: n, copium: n } } — counts the user added.
export function countsFor(uni, votes) {
  const mine = votes[uni.id] || { accurate: 0, copium: 0 };
  const accurate = mine.accurate;
  const copium = mine.copium;
  const total = accurate + copium;
  return {
    accurate,
    copium,
    total,
    accuratePct: total ? Math.round((accurate / total) * 100) : 0,
    seed: { accurate: 0, copium: 0 },
    mine,
  };
}

// Toggle one of the user's votes on/off. Returns the new votes object.
export function toggleVote(votes, uniId, side) {
  const next = { ...votes };
  const mine = { ...(next[uniId] || { accurate: 0, copium: 0 }) };
  const other = side === "accurate" ? "copium" : "accurate";
  if (mine[side] > 0) {
    mine[side] = 0; // clicking again retracts your vote
  } else {
    mine[side] = 1;
    mine[other] = 0; // one vote per person per school, pick a side
  }
  next[uniId] = mine;
  return next;
}
