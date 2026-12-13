import { X, Scale } from "lucide-react";

export function CompareTray({ picked, onRemove, onOpen, onClear, lang = "en" }) {
  if (picked.length === 0) return null;
  const zh = lang === "zh";
  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[min(calc(100vw-1.5rem),640px)] -translate-x-1/2">
      <div className="paper-card-sm flex flex-wrap items-center gap-2 px-4 py-3">
        <Scale className="h-4 w-4 shrink-0 text-[var(--red)]" />
        <span className="text-sm font-black">
          {zh ? `正面對決 (${picked.length}/2)：` : `Compare (${picked.length}/2):`}
        </span>
        {picked.map((u) => (
          <span
            key={u.id}
            className="inline-flex items-center gap-1 rounded-full border-2 border-[var(--line)] bg-[var(--sand-soft)] px-2.5 py-0.5 text-xs font-bold"
          >
            {u.shortName}
            <button
              onClick={() => onRemove(u.id)}
              aria-label={`Remove ${u.name} from comparison`}
              className="rounded-full p-0.5 hover:bg-[var(--red)] hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <span className="ml-auto flex gap-2">
          <button
            onClick={onClear}
            className="text-xs font-bold text-[var(--ink-soft)] underline underline-offset-2"
          >
            {zh ? "清除" : "Clear"}
          </button>
          <button
            onClick={onOpen}
            disabled={picked.length < 2}
            className="btn-hard btn-red !min-h-0 !px-3 !py-1.5 !text-xs"
          >
            {zh ? "立即對決" : "Compare now"}
          </button>
        </span>
      </div>
    </div>
  );
}

function ScoreRow({ label, a, b }) {
  return (
    <tr className="border-b border-[var(--line-soft)]">
      <th className="py-2 pr-2 text-left text-xs font-bold text-[var(--ink-soft)]">
        {label}
      </th>
      <td className="py-2 text-center font-mono font-bold">{a}</td>
      <td className="py-2 text-center font-mono font-bold">{b}</td>
    </tr>
  );
}

export function CompareView({ a, b, onClose, lang = "en" }) {
  if (!a || !b) return null;
  const zh = lang === "zh";
  const delta = (u) => u.qsRank - u.realityRank;
  const verdict = (u) => {
    const d = delta(u);
    if (zh) {
      return d >= 20
        ? `被 QS 嚴重低估 ${d} 名 —— 冤案級神校。`
        : d > 0
        ? `被低估 ${d} 名。`
        : d <= -15
        ? `灌水膨脹 ${Math.abs(d)} 名 —— 高度造假警報。`
        : d < 0
        ? `灌水 ${Math.abs(d)} 名。`
        : "與 QS 原排名完全一致，難得公道。";
    }
    return d >= 20
      ? `Robbed by ${d} spots — QS slept on this one.`
      : d > 0
      ? `Underrated by ${d} spots.`
      : d <= -15
      ? `Inflated by ${Math.abs(d)} spots — fraud alert.`
      : d < 0
      ? `Inflated by ${Math.abs(d)} spots.`
      : "Ranked exactly where QS put it. Suspiciously fair.";
  };
  const winner = a.realityRank < b.realityRank ? a.shortName : b.shortName;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Compare ${a.name} and ${b.name}`}
      onClick={onClose}
    >
      <div
        className="paper-card my-8 w-full max-w-3xl p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="kicker">{zh ? "一對一正面對決" : "HEAD-TO-HEAD"}</span>
            <h2 className="font-display mt-3 text-2xl leading-tight sm:text-3xl">
              {a.shortName} vs. {b.shortName}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              {zh ? (
                <>
                  現實榜認定 <b className="text-[var(--ink)]">{winner}</b> 勝出；QS 顯然不這麼認為。
                </>
              ) : (
                <>
                  Reality says <b className="text-[var(--ink)]">{winner}</b> wins this one. QS disagrees, obviously.
                </>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close comparison"
            className="btn-hard !min-h-0 !px-3 !py-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <table className="mt-5 w-full table-fixed break-words text-sm">
          <thead>
            <tr className="border-b-[3px] border-[var(--line)]">
              <th className="py-2 text-left" />
              <th className="py-2 text-center">
                <span className="block break-words font-black">{a.name}</span>
                <span className="text-xs font-medium text-[var(--ink-soft)]">{a.country}</span>
              </th>
              <th className="py-2 text-center">
                <span className="block break-words font-black">{b.name}</span>
                <span className="text-xs font-medium text-[var(--ink-soft)]">{b.country}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <ScoreRow label={zh ? "現實排名" : "Reality Rank"} a={`#${a.realityRank}`} b={`#${b.realityRank}`} />
            <ScoreRow label={zh ? "QS 排名 (2025)" : "QS Rank (2025)"} a={`#${a.qsRank}`} b={`#${b.qsRank}`} />
            <ScoreRow
              label={zh ? "QS → 現實落差" : "QS → Reality delta"}
              a={delta(a) > 0 ? `+${delta(a)}` : `${delta(a)}`}
              b={delta(b) > 0 ? `+${delta(b)}` : `${delta(b)}`}
            />
            <ScoreRow label={zh ? "學費性價比 ROI" : "Tuition ROI"} a={a.reality.metrics.roi} b={b.reality.metrics.roi} />
            <ScoreRow label={zh ? "研究硬實力" : "Research Rigor"} a={a.reality.metrics.researchRigor} b={b.reality.metrics.researchRigor} />
            <ScoreRow label={zh ? "就業市場" : "Job Market"} a={a.reality.metrics.jobMarket} b={b.reality.metrics.jobMarket} />
            <ScoreRow label={zh ? "身心／天氣" : "Sanity / Weather"} a={a.reality.metrics.mentalHealth} b={b.reality.metrics.mentalHealth} />
          </tbody>
        </table>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          {[a, b].map((u) => (
            <div key={u.id} className="rounded-lg border-2 border-[var(--line-soft)] p-3 text-sm">
              <div className="font-black">{u.shortName}</div>
              <p className="mt-1 text-[var(--ink-soft)]">{verdict(u)}</p>
              <p className="mt-2 text-xs italic text-[var(--ink-soft)]">
                &ldquo;{u.reality.headline}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
