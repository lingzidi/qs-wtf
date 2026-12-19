import { memo, useEffect, useMemo, useRef, useState } from "react";
import { COPY } from "../lib/i18n";

// Full-bleed hero: giant bleeding rank numeral, letter-by-letter keyword,
// a poppable "#2 IN THE WORLD!" balloon (Imperial, QS 2025 — verified in
// data; Reality #12), HUD corners with counts computed from the data,
// and the physical Delusion/Reality audit switch. The balloon is pure
// garnish: every word of content is visible whether it pops or not.
function Letters({ text }) {
  // Word-level wrapping: letters animate individually, but spaces stay
  // real break opportunities so narrow screens wrap between words
  // instead of clipping the last word (the old \u00A0 made the whole
  // line one unbreakable run).
  let i = 0;
  return (
    <>
      {text.split(" ").map((word, w, words) => (
        <span key={w}>
          <span className="inline-block whitespace-nowrap" aria-hidden="true">
            {[...word].map((ch) => (
              <span key={i} className="letter-in" style={{ "--i": i++ }}>
                {ch}
              </span>
            ))}
          </span>
          {w < words.length - 1 ? " " : null}
        </span>
      ))}
      <span className="sr-only">{text}</span>
    </>
  );
}

function Hero({ universities, mode, lang, onSwitchMode, prePopped }) {
  const t = COPY[lang] || COPY.en;
  const isReality = mode === "reality";
  const [poppedOverride, setPopped] = useState(null);
  const popped = poppedOverride ?? Boolean(prePopped);
  const heroRef = useRef(null);
  const balloonRef = useRef(null);

  // Scrolling past the hero pops the balloon for you (reversible via
  // the re-inflate button; reduced-motion users get the static stamp).
  useEffect(() => {
    if (popped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        // Pop once the balloon has been seen and is heading off the
        // top of the viewport — not before the user ever sees it.
        const el = balloonRef.current;
        const threshold = el
          ? el.offsetTop + el.offsetHeight * 0.4 - window.innerHeight * 0.55
          : 320;
        if (window.scrollY > Math.max(160, threshold)) setPopped(true);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [popped]);

  const stats = useMemo(() => {
    const deltas = universities.map((u) => u.qsRank - u.realityRank);
    const abs = [...deltas].map(Math.abs).sort((a, b) => a - b);
    const fraud = universities.reduce((a, b) =>
      a.qsRank - a.realityRank < b.qsRank - b.realityRank ? a : b,
    );
    const robbed = universities.reduce((a, b) =>
      a.qsRank - a.realityRank > b.qsRank - b.realityRank ? a : b,
    );
    return {
      fraud,
      robbed,
      medianAbs: abs[Math.floor(abs.length / 2)],
      inflated: deltas.filter((d) => d < 0).length,
      robbedCount: deltas.filter((d) => d > 0).length,
      exact: deltas.filter((d) => d === 0).length,
      regions: new Set(universities.map((u) => u.region)).size,
      countries: new Set(universities.map((u) => u.country)).size,
    };
  }, [universities]);

  const imperial = universities.find((u) => u.id === "imperial");
  const jump = (id) => {
    window.location.hash = `uni=${id}`;
  };

  return (
    <section ref={heroRef} className="hero-ledger-bg relative overflow-hidden border-b-[3px] border-[var(--line)]">
      <div className="hero-giant" aria-hidden="true">
        #{imperial.qsRank}
      </div>
      <div className="relative mx-auto max-w-[1400px] px-4 pb-8 pt-5 sm:px-6 lg:px-10">
        {/* HUD top row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="hud min-w-0">{t.hudFile}</span>
          <span className="hud min-w-0">
            {t.hudAudited(universities.length)} · QS 2025 → REALITY
          </span>
        </div>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10">
          <div className="min-w-0">
            <span className="kicker">{isReality ? t.kickerReality : t.kickerDelusion}</span>
            <h1 className="font-display mt-4 text-[clamp(29px,8.6vw,96px)] leading-[1.02] tracking-tight">
              {isReality ? t.heroLine1Reality : t.heroLine1Delusion}
              <br />
              <span className="red-pen-word">
                <Letters text={isReality ? t.heroLine2Reality : t.heroLine2Delusion} />
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-soft)] sm:text-base">
              {isReality ? t.heroDescReality : t.heroDescDelusion}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="#chart" className="btn-hard btn-red">
                {lang === "zh" ? "互動散點圖 & 搵學校" : "Interactive Chart & Search"}
              </a>
              <a href="#ranking" className="btn-hard btn-paper">
                {t.ctaAudit}
              </a>
              <a href="#rig" className="btn-hard btn-paper">
                {t.ctaRig}
              </a>
              <button
                type="button"
                role="switch"
                aria-checked={isReality}
                aria-label={t.switchLabel}
                data-mode={mode}
                onClick={() => onSwitchMode(isReality ? "delusion" : "reality")}
                className="audit-switch"
              >
                <span className="knob" aria-hidden="true" />
                <span className="side side-delusion">† {t.modeDelusion}</span>
                <span className="side side-reality">§ {t.modeReality}</span>
              </button>
            </div>
          </div>

          {/* Balloon / popped stamp */}
          <div className="mx-auto flex flex-col items-center lg:mx-0">
            <div className="balloon-wrap" ref={balloonRef}>
              {!popped ? (
                <button
                  type="button"
                  className="balloon-btn"
                  aria-label={`${t.balloonPop}: ${imperial.name}, QS #${imperial.qsRank}`}
                  onClick={() => setPopped(true)}
                >
                  <span className="balloon-body">
                    <span className="font-display text-[clamp(26px,4vw,38px)] leading-none">
                      {t.balloonText}
                    </span>
                    <span className="mt-2 text-[12px] font-black uppercase tracking-wider">
                      {t.balloonSub}
                    </span>
                    <span className="mt-1 font-mono text-[11px] font-bold opacity-70">
                      QS #{imperial.qsRank} · 2025
                    </span>
                  </span>
                  <span className="balloon-knot" aria-hidden="true" />
                  <span className="balloon-string" aria-hidden="true" />
                </button>
              ) : (
                <div className="balloon-popped pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                    <span
                      key={deg}
                      className="burst-line"
                      style={{ transform: `rotate(${deg}deg) translateX(50px)` }}
                      aria-hidden="true"
                    />
                  ))}
                  <div className="stamp !rotate-[-7deg]">
                    <span className="small">{t.balloonPopped} {t.stampTop}</span>
                    <span className="big">
                      {imperial.shortName} #{imperial.realityRank}
                    </span>
                    <span className="small">
                      QS #{imperial.qsRank} → REALITY #{imperial.realityRank} ({imperial.qsRank - imperial.realityRank})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPopped(false)}
                    className="pointer-events-auto relative z-20 mt-6 min-h-11 rounded-full bg-[var(--paper)] px-4 py-2 text-[12px] font-black text-[var(--red-deep)] underline underline-offset-4"
                  >
                    ↺ {t.balloonReinflate}
                  </button>
                </div>
              )}
            </div>
            {!popped && (
              <p className="mt-1 max-w-[260px] text-center text-[12px] font-bold text-[var(--ink-soft)]">
                {t.balloonHint}
              </p>
            )}
          </div>
        </div>

        {/* Ledger — every number computed from the data, none hard-coded */}
        <div className="ledger relative mt-8" aria-label="Key numbers">
          <div>
            <div className="num">{universities.length}</div>
            <div className="lab">{t.hudAudited(universities.length)} · Reality 1–{universities.length}</div>
            <div className="lab font-mono !text-[11px] font-bold uppercase tracking-wider">
              QS 2025 · {stats.countries} {lang === "zh" ? "個國家/地區" : "countries"} · {stats.regions}{" "}
              {lang === "zh" ? "大區" : "regions"}
            </div>
          </div>
          <div>
            <button type="button" className="hud !text-left" onClick={() => jump(stats.fraud.id)}>
              <span className="num block text-[var(--red)]">
                {stats.fraud.qsRank - stats.fraud.realityRank} {stats.fraud.shortName}
              </span>
              <span className="lab block normal-case tracking-normal">
                {t.hudInflation}: QS #{stats.fraud.qsRank} → Reality #{stats.fraud.realityRank}
              </span>
              <span className="lab block break-words normal-case tracking-normal">
                {stats.fraud.name} · {stats.fraud.country}
              </span>
            </button>
          </div>
          <div>
            <button type="button" className="hud !text-left" onClick={() => jump(stats.robbed.id)}>
              <span className="num block text-[var(--green)]">
                +{stats.robbed.qsRank - stats.robbed.realityRank} {stats.robbed.shortName}
              </span>
              <span className="lab block normal-case tracking-normal">
                {t.hudRobbed}: QS #{stats.robbed.qsRank} → Reality #{stats.robbed.realityRank}
              </span>
              <span className="lab block break-words normal-case tracking-normal">
                {stats.robbed.name} · {stats.robbed.country}
              </span>
            </button>
          </div>
          <div>
            <div className="num">±{stats.medianAbs}</div>
            <div className="lab">{t.hudMedian}</div>
            <div className="lab font-mono !text-[11px] font-bold uppercase tracking-wider">
              {t.ledgerInflated(stats.inflated)} · {t.ledgerRobbed(stats.robbedCount)} ·{" "}
              {t.hudExact(stats.exact)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(Hero);
