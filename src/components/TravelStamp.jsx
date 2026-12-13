import { memo, useEffect, useRef } from "react";
import { COPY } from "../lib/i18n";

// The travelling audit stamp: a circular red stamp that follows you
// down the archive, filling its ring as you scroll ("AUDITED 42%").
// Tap it to return to the top. Percent + ring are written directly to
// the DOM in a rAF scroll handler. Lifts above the compare tray when
// the tray is on screen so the two never overlap on mobile.
const R = 30;
const CIRC = 2 * Math.PI * R;

function TravelStamp({ lang, lifted }) {
  const t = COPY[lang] || COPY.en;
  const pctRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (pctRef.current) pctRef.current.textContent = `${Math.round(p * 100)}%`;
      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = String(CIRC * (1 - p));
      }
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
    <button
      type="button"
      className={`travel-stamp ${lifted ? "lifted" : ""}`}
      aria-label={`${t.stampProgress} — ${t.backToTop}`}
      title={t.backToTop}
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        })
      }
    >
      <svg className="ring" width="68" height="68" viewBox="0 0 68 68" aria-hidden="true">
        <circle
          ref={ringRef}
          cx="34"
          cy="34"
          r={R}
          fill="none"
          stroke="var(--red)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC}
          opacity="0.85"
        />
      </svg>
      <span className="stamp-label text-[9px] font-black tracking-[0.18em]">{t.stampProgress}</span>
      <span ref={pctRef} className="stamp-pct font-mono text-[15px] font-black leading-none">
        0%
      </span>
    </button>
  );
}

export default memo(TravelStamp);
