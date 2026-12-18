import { UNIVERSITIES } from "../data/universities";

// Static audit strip (replaced the scrolling satire ticker). Every
// number is computed from the data at render, none hard-coded:
// school count, median |QS − Reality|, and the inflated / robbed /
// exact split. QS ranks shown across the site are QS 2025; Reality
// Rank is editorial opinion, not a formula — stated here, in plain
// type, where the ticker used to shout.
const deltas = UNIVERSITIES.map((u) => u.qsRank - u.realityRank);
const absSorted = [...deltas].map(Math.abs).sort((a, b) => a - b);
const STATS = {
  n: UNIVERSITIES.length,
  medianAbs: absSorted[Math.floor(absSorted.length / 2)],
  inflated: deltas.filter((d) => d < 0).length,
  robbed: deltas.filter((d) => d > 0).length,
  exact: deltas.filter((d) => d === 0).length,
};

export default function SatireTicker({ isReality, lang = "en" }) {
  const zh = lang === "zh";
  const items = zh
    ? [
        `§ 審計檔案 QS-2025`,
        `${STATS.n} 校`,
        `Reality Rank 1–${STATS.n} = 編輯意見`,
        `|Δ| 中位數 ${STATS.medianAbs}`,
        `${STATS.inflated} 灌水 · ${STATS.robbed} 被冤 · ${STATS.exact} 排啱`,
        ...(isReality ? [] : [`幻覺榜 = 諷刺重排`]),
      ]
    : [
        `§ AUDIT FILE QS-2025`,
        `${STATS.n} schools`,
        `Reality Rank 1–${STATS.n} = editorial opinion`,
        `median |Δ| ${STATS.medianAbs}`,
        `${STATS.inflated} inflated · ${STATS.robbed} robbed · ${STATS.exact} exact`,
        ...(isReality ? [] : [`Delusion Rank = satire re-rank`]),
      ];
  return (
    <div
      data-audit-strip="static"
      className="border-b-2 border-[var(--line)] bg-[var(--paper-2)] text-[var(--ink)]"
    >
      <p className="mx-auto flex max-w-[1400px] flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2 font-mono text-[11px] font-bold leading-relaxed tracking-wide sm:px-6 sm:text-xs lg:px-10">
        {items.map((item, i) => (
          <span key={item} className="inline-flex items-baseline gap-3">
            {i > 0 && (
              <span aria-hidden="true" className="text-[var(--red)]">
                ·
              </span>
            )}
            <span className={i === 0 ? "text-[var(--red)]" : undefined}>{item}</span>
          </span>
        ))}
      </p>
    </div>
  );
}
