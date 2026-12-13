import { memo } from "react";
import { COPY } from "../lib/i18n";

// Hall of Shame: four exhibit cards fanned over a giant outlined SHAME
// (desktop) / tilted stack (mobile). Stats are computed from the data;
// tapping a card deep-links to its dossier (#uni=<id>).
const HALL_IDS = ["melbourne", "gatech", "sydney", "imperial"];

function HallOfShame({ universities, lang }) {
  const t = COPY[lang] || COPY.en;
  const cards = HALL_IDS.map((id, i) => ({
    uni: universities.find((u) => u.id === id),
    copy: t.hall[i],
  })).filter((c) => c.uni);

  return (
    <section className="relative overflow-hidden border-y-[3px] border-[var(--line)] bg-[var(--sand-soft)]">
      <div className="hall-giant" aria-hidden="true">
        SHAME
      </div>
      <div className="relative mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="sec-stamp" aria-hidden="true">
              02
            </span>
            <div className="min-w-0">
              <p className="hud !text-[var(--red)]">{t.hallKicker}</p>
              <h2 className="font-display text-[clamp(30px,5vw,58px)] leading-none">
                {t.hallTitle}
              </h2>
            </div>
          </div>
          <p className="max-w-sm text-sm font-bold text-[var(--ink-soft)]">{t.hallSub}</p>
        </div>

        <div className="hall-fan mt-8 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 lg:gap-3">
          {cards.map(({ uni, copy }, i) => {
            const delta = uni.qsRank - uni.realityRank;
            return (
              <button
                key={uni.id}
                type="button"
                onClick={() => {
                  window.location.hash = `uni=${uni.id}`;
                }}
                className="hall-card paper-card relative flex h-full w-full min-w-0 flex-col p-4 text-left sm:p-5"
                aria-label={`${uni.name}: QS #${uni.qsRank} → Reality #${uni.realityRank}`}
              >
                <span className="hud !text-[var(--red)]">
                  {t.exhibit} 0{i + 1} · {t.fileNo} {uni.id.toUpperCase()}
                </span>
                <span className="mt-2 block text-[11px] font-black uppercase tracking-wider text-[var(--red-deep)]">
                  {copy.badge}
                </span>
                <span className="font-display mt-1 block break-words text-2xl leading-tight">
                  {uni.shortName}
                </span>
                <span className="block break-words text-[12px] font-bold text-[var(--ink-soft)]">
                  {uni.name} · {uni.country}
                </span>
                <span className="delta-mega mt-2 block text-[var(--red)]">
                  {delta > 0 ? `+${delta}` : delta}
                </span>
                <span className="mt-1 block font-mono text-sm font-black">
                  <span className="qs-struck">QS #{uni.qsRank}</span> → Reality #{uni.realityRank}
                </span>
                <span className="mt-2 block text-[13px] leading-snug text-[var(--ink-soft)]">
                  {copy.quip}
                </span>
                <span className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-[10px] font-black uppercase tracking-wide">
                  <span className="border-2 border-[var(--line-soft)] px-1.5 py-1 text-center">
                    ROI {uni.reality.metrics.roi}
                  </span>
                  <span className="border-2 border-[var(--line-soft)] px-1.5 py-1 text-center">
                    {lang === "zh" ? "研究" : "Rigor"} {uni.reality.metrics.researchRigor}
                  </span>
                  <span className="border-2 border-[var(--line-soft)] px-1.5 py-1 text-center">
                    {lang === "zh" ? "就業" : "Jobs"} {uni.reality.metrics.jobMarket}
                  </span>
                </span>
                <span className="mt-auto block pt-3 text-[12px] font-black text-[var(--red-deep)] underline underline-offset-4">
                  {lang === "zh" ? "開卷宗 →" : "Open dossier →"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default memo(HallOfShame);
