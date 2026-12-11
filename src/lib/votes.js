// Persistent voting.
// Old bug (AuditCard.jsx): "Dead Accurate" was just uni.karma, and
// "Pure Copium" was literally Math.round(karma * 0.18) — a fixed 18%
// seed presented as live votes. The only thing persisted was which
// button you had pressed (App.jsx: qswtf_reactions), not any count.
// New: the seed numbers are labelled as starting tallies, and every
// click really adds/removes one vote, stored in localStorage under
// qswtf_votes_v2, so counts and percentages change and survive reload.
const KEY = "qswtf_votes_v2";

export function seedCounts(uni) {
  const accurate = uni.karma || 0;
  const copium = Math.max(12, Math.round(accurate * 0.18));
  return { accurate, copium };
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
  const seed = seedCounts(uni);
  const mine = votes[uni.id] || { accurate: 0, copium: 0 };
  const accurate = seed.accurate + mine.accurate;
  const copium = seed.copium + mine.copium;
  const total = accurate + copium;
  return {
    accurate,
    copium,
    total,
    accuratePct: total ? Math.round((accurate / total) * 100) : 0,
    seed,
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
