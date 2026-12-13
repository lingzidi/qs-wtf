import { memo, useEffect, useRef } from "react";
import { COPY } from "../lib/i18n";

// Act 1 — the red pen. A pinned "official list" sheet; scrolling scrubs
// a red strike through three real rows (Imperial QS #2, USYD #18,
// Georgia Tech #114 — ranks read from the data, not typed here) while
// the corrected Reality ranks slide in, ending in a big audit stamp.
// Progress is written straight to CSS variables in a rAF scroll handler
// (no React state per frame), and the scrub is fully reversible.
// Reduced motion: CSS collapses the section to the finished sheet.
const ROW_IDS = ["imperial", "sydney", "gatech"];

const clamp01 = (n) => Math.min(1, Math.max(0, n));
// Each row strikes over its own slice of the scroll; stamp lands last.
const slice = (p, start, end) => clamp01((p - start) / (end - start));

function ActOne({ universities, lang }) {
  const t = COPY[lang] || COPY.en;
  const sectionRef = useRef(null);
  const rows = ROW_IDS.map((id) => universities.find((u) => u.id === id)).filter(Boolean);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? clamp01(-rect.top / total) : 1;
      el.style.setProperty("--p0", slice(p, 0.08, 0.34).toFixed(3));
      el.style.setProperty("--p1", slice(p, 0.36, 0.62).toFixed(3));
      el.style.setProperty("--p2", slice(p, 0.64, 0.86).toFixed(3));
      el.style.setProperty("--stamp", slice(p, 0.86, 0.99).toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={sectionRef} className="act1 relative" aria-label={t.act1Kicker}>
      <div className="act1-sticky">
        <div className="act1-giant" aria-hidden="true">
          §01
        </div>
        <div className="relative mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="sec-stamp" aria-hidden="true">
              01
            </span>
            <div className="min-w-0">
              <p className="hud !text-[var(--red)]">{t.act1Kicker}</p>
              <h2 className="font-display text-[clamp(26px,4.4vw,52px)] leading-tight">
                {t.act1Title}
              </h2>
            </div>
          </div>

          <div className="paper-card relative mt-6 p-4 sm:px-8 sm:py-6">
            <p className="hud border-b-2 border-dashed border-[var(--line-soft)] pb-3">
              {t.act1PaperTitle}
            </p>
            <ol className="divide-y divide-[var(--line-soft)]">
              {rows.map((u, i) => {
                const delta = u.qsRank - u.realityRank;
                return (
                  <li
                    key={u.id}
                    className="act1-row flex flex-col items-start gap-x-5 gap-y-2 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:py-5"
                    style={{ "--p": `var(--p${i})` }}
                  >
                    <span className="font-display text-[clamp(34px,6vw,72px)] leading-none">
                      #{u.qsRank}
                    </span>
                    <span className="w-full min-w-0 sm:w-auto sm:flex-1">
                      <span className="font-display block break-words text-[clamp(20px,5.6vw,36px)] leading-tight">
                        {u.name}
                      </span>
                      <span className="text-sm font-bold text-[var(--ink-soft)]">
                        {u.country} · QS 2025
                      </span>
                    </span>
                    <span
                      className={`act1-fix inline-flex max-w-full flex-wrap items-center gap-2 border-[3px] px-3 py-1.5 font-mono text-sm font-black sm:text-base ${
                        delta < 0
                          ? "border-[var(--red)] text-[var(--red)]"
                          : "border-[var(--green)] text-[var(--green)]"
                      }`}
                    >
                      → Reality #{u.realityRank} ({delta > 0 ? `+${delta}` : delta})
                    </span>
                    <span className="act1-strike" aria-hidden="true" />
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-[var(--line-soft)] pt-4">
              <p className="max-w-md text-sm font-bold text-[var(--ink-soft)]">{t.act1Scroll}</p>
              <div className="act1-final-stamp pointer-events-none shrink-0" aria-hidden="true">
                <div className="stamp !rotate-0">
                  <span className="small">{t.act1StampTop}</span>
                  <span className="big">{t.act1StampBig}</span>
                  <span className="small">{t.act1StampBottom}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(ActOne);
