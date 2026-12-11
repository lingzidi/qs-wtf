import { useEffect, useRef, useState, useCallback } from "react";

const FX_COPY = {
  en: {
    harvested: "Tuition harvested",
    coinPop: "+$55k",
    surveyTitle: "📧 QS Academic Reputation Survey",
    surveyBody: "Please name 30 foreign universities you have genuinely heard of.",
    surveyA: "Copy last year's list",
    surveyB: "Pick my alma mater 30 times",
    surveyThanks: "Thank you! Your response has been weighted at 30%.",
    sweepHint: "Move your cursor over the cobwebs to sweep them",
    crackHint: "Click empty space to crack the screen further",
    critical: "BULLSHIT CRITICAL",
  },
  zh: {
    harvested: "已收割學費",
    coinPop: "+5.5 萬美元",
    surveyTitle: "📧 QS 學術聲譽問卷",
    surveyBody: "請列出 30 所你真正聽過的外國大學。",
    surveyA: "直接抄去年的名單",
    surveyB: "母校填 30 次",
    surveyThanks: "感謝填答！你的回覆已佔總排名 30% 權重。",
    sweepHint: "滑鼠掃過角落即可清掉蜘蛛網",
    crackHint: "點擊空白處可以把螢幕敲得更裂",
    critical: "唬爛指數爆表",
  },
};

const CORNERS = ["tl", "tr", "bl", "br"];

function Cobweb({ corner, opacity, showSpider }) {
  const pos = {
    tl: "left-0 top-0",
    tr: "right-0 top-0 -scale-x-100",
    bl: "left-0 bottom-0 -scale-y-100",
    br: "right-0 bottom-0 -scale-100",
  }[corner];
  return (
    <svg
      className={`absolute h-28 w-28 transition-opacity duration-500 sm:h-36 sm:w-36 ${pos}`}
      style={{ opacity }}
      viewBox="0 0 160 160"
      fill="none"
    >
      <g stroke="#7a7064" strokeWidth="1" strokeLinecap="round">
        <line x1="0" y1="0" x2="155" y2="10" />
        <line x1="0" y1="0" x2="138" y2="58" />
        <line x1="0" y1="0" x2="108" y2="108" />
        <line x1="0" y1="0" x2="58" y2="138" />
        <line x1="0" y1="0" x2="10" y2="155" />
        <path d="M34 2 Q30 16 24 24 Q16 30 2 34" />
        <path d="M66 5 Q58 30 46 46 Q30 58 5 66" />
        <path d="M100 7 Q88 44 70 70 Q44 88 7 100" />
        <path d="M134 9 Q116 60 92 92 Q60 116 9 134" />
      </g>
      {showSpider && (
        <g className="fx-spider">
          <line x1="92" y1="92" x2="92" y2="122" stroke="#7a7064" strokeWidth="0.8" />
          <circle cx="92" cy="125" r="3.5" fill="#16130e" />
          <circle cx="92" cy="130" r="2.4" fill="#16130e" />
          <path
            d="M88.5 124 L83 120 M88.5 126 L82 127 M88.5 128 L83 132 M95.5 124 L101 120 M95.5 126 L102 127 M95.5 128 L101 132"
            stroke="#16130e"
            strokeWidth="1"
          />
        </g>
      )}
    </svg>
  );
}

export default function SimulatorFX({ weights, bullshitScore, lang = "en" }) {
  const t = FX_COPY[lang] || FX_COPY.en;

  const crackLevel =
    weights.vibes >= 55 || bullshitScore >= 76
      ? Math.min(1, Math.max((weights.vibes - 50) / 45, (bullshitScore - 72) / 26, 0.15))
      : 0;
  const cobwebLevel = weights.outcomes <= 25 ? Math.min(1, (26 - weights.outcomes) / 26) : 0;
  const whaleLevel = weights.whales >= 50 ? Math.min(1, (weights.whales - 45) / 55) : 0;
  const pdfLevel = weights.pdfs >= 50 ? Math.min(1, (weights.pdfs - 45) / 55) : 0;
  const surveyOn = weights.vibes >= 70;

  // ---------- Cobweb sweeping (cursor brushes webs away; they regrow) ----------
  const [sweptAt, setSweptAt] = useState({ tl: 0, tr: 0, bl: 0, br: 0 });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!cobwebLevel) return;
    const onMove = (e) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const r = 170;
      const hits = {
        tl: e.clientX < r && e.clientY < r,
        tr: e.clientX > w - r && e.clientY < r,
        bl: e.clientX < r && e.clientY > h - r,
        br: e.clientX > w - r && e.clientY > h - r,
      };
      if (Object.values(hits).some(Boolean)) {
        const ts = Date.now();
        setSweptAt((prev) => {
          const next = { ...prev };
          CORNERS.forEach((c) => {
            if (hits[c]) next[c] = ts;
          });
          return next;
        });
      }
    };
    const tick = setInterval(() => setNow(Date.now()), 400);
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      clearInterval(tick);
      window.removeEventListener("mousemove", onMove);
    };
  }, [cobwebLevel]);

  const cobwebOpacity = (corner) => {
    const base = 0.18 + cobwebLevel * 0.27; // max 0.45 — never blocks content
    const since = now - sweptAt[corner];
    if (since < 600) return 0.03;
    if (since < 5000) return base * ((since - 600) / 4400);
    return base;
  };

  // ---------- Click-to-crack (only on empty space, never on controls) ----------
  const [clickCracks, setClickCracks] = useState([]);
  useEffect(() => {
    if (!crackLevel) {
      setClickCracks([]);
      return;
    }
    const onClick = (e) => {
      if (e.target.closest("button, a, input, label, textarea, select, [role='button']")) return;
      const id = Date.now() + Math.random();
      const rays = Array.from({ length: 6 + Math.floor(Math.random() * 4) }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.6;
        const len = 40 + Math.random() * 90;
        const mid = len * (0.4 + Math.random() * 0.2);
        const bend = (Math.random() - 0.5) * 0.5;
        return `M0 0 L${Math.cos(ang + bend) * mid} ${Math.sin(ang + bend) * mid} L${Math.cos(ang) * len} ${Math.sin(ang) * len}`;
      });
      setClickCracks((prev) => [...prev.slice(-7), { id, x: e.clientX, y: e.clientY, rays }]);
      setTimeout(() => setClickCracks((prev) => prev.filter((c) => c.id !== id)), 6000);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [crackLevel]);

  // ---------- Clickable falling tuition coins ----------
  const [collected, setCollected] = useState(0);
  const [pops, setPops] = useState([]);
  const coinCount = whaleLevel ? Math.round(3 + whaleLevel * 6) : 0;
  const [coinSeeds, setCoinSeeds] = useState(() =>
    Array.from({ length: 9 }, (_, i) => ({ key: i, left: Math.random() * 92 + 2, dur: 7 + Math.random() * 6, delay: -Math.random() * 10 }))
  );
  const popCoin = (e, idx) => {
    e.stopPropagation();
    const id = Date.now() + Math.random();
    setCollected((c) => c + 55);
    setPops((p) => [...p, { id, x: e.clientX, y: e.clientY }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 900);
    setCoinSeeds((seeds) =>
      seeds.map((s, i) =>
        i === idx ? { key: s.key + 100, left: Math.random() * 92 + 2, dur: 7 + Math.random() * 6, delay: 0 } : s
      )
    );
  };

  // ---------- ESG leaves trailing the cursor ----------
  const [leaves, setLeaves] = useState([]);
  const lastLeaf = useRef(0);
  useEffect(() => {
    if (!pdfLevel) {
      setLeaves([]);
      return;
    }
    const onMove = (e) => {
      const ts = Date.now();
      if (ts - lastLeaf.current < 110 - pdfLevel * 50) return;
      lastLeaf.current = ts;
      const id = ts + Math.random();
      const glyph = ["🌿", "🍃", "♻️", "📄"][Math.floor(Math.random() * 4)];
      setLeaves((prev) => [...prev.slice(-14), { id, x: e.clientX, y: e.clientY, glyph, dx: (Math.random() - 0.5) * 60 }]);
      setTimeout(() => setLeaves((prev) => prev.filter((l) => l.id !== id)), 1300);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [pdfLevel]);

  // ---------- Fake QS survey toast (high HR vibes) ----------
  const [survey, setSurvey] = useState(null); // null | "ask" | "thanks"
  useEffect(() => {
    if (!surveyOn) {
      setSurvey(null);
      return;
    }
    const first = setTimeout(() => setSurvey((s) => s || "ask"), 1500);
    const loop = setInterval(() => setSurvey((s) => s || "ask"), 20000);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
    };
  }, [surveyOn]);
  const answerSurvey = useCallback(() => {
    setSurvey("thanks");
    setTimeout(() => setSurvey(null), 2200);
  }, []);

  // ---------- Critical flash when Bullshit Index crosses 90 ----------
  const [flashKey, setFlashKey] = useState(0);
  const wasCritical = useRef(false);
  useEffect(() => {
    const crit = bullshitScore >= 90;
    if (crit && !wasCritical.current) setFlashKey((k) => k + 1);
    wasCritical.current = crit;
  }, [bullshitScore]);

  const anything = crackLevel || cobwebLevel || whaleLevel || pdfLevel || surveyOn || bullshitScore >= 90;
  if (!anything && clickCracks.length === 0) return null;

  return (
    <>
      {/* Non-blocking visual layer */}
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
        {/* Critical flash */}
        {bullshitScore >= 90 && (
          <div key={flashKey} className="fx-critical absolute inset-0">
            <div className="absolute left-1/2 top-24 -translate-x-1/2 rounded border-[3px] border-[var(--red)] bg-[var(--paper-2)] px-3 py-1 font-mono text-xs font-black tracking-widest text-[var(--red)]">
              ⚠ {t.critical} {bullshitScore}%
            </div>
          </div>
        )}

        {/* Static cracks — low opacity, thin, edge-weighted */}
        {crackLevel > 0 && (
          <svg
            className="absolute inset-0 h-full w-full"
            style={{ opacity: 0.18 + crackLevel * 0.42 }}
            viewBox="0 0 1200 800"
            preserveAspectRatio="none"
          >
            <g stroke="#16130e" strokeWidth="1.6" fill="none" strokeLinecap="round">
              <path d="M1180 60 L1110 120 L1040 140 L980 200" />
              <path d="M1110 120 L1120 210 L1080 290" />
              <path d="M1180 60 L1140 20" />
              {crackLevel > 0.45 && (
                <>
                  <path d="M20 740 L90 690 L170 670 L230 610" />
                  <path d="M90 690 L110 610 L150 560" />
                  <path d="M20 740 L60 790" />
                </>
              )}
            </g>
          </svg>
        )}

        {/* Click-spawned cracks */}
        {clickCracks.map((c) => (
          <svg
            key={c.id}
            className="fx-crack-pop absolute overflow-visible"
            style={{ left: c.x, top: c.y, width: 1, height: 1 }}
          >
            <g stroke="#16130e" strokeWidth="1.5" fill="none" strokeLinecap="round">
              {c.rays.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
            <circle r="3" fill="#16130e" />
          </svg>
        ))}

        {/* Corner cobwebs — small, faded, sweepable */}
        {cobwebLevel > 0 &&
          CORNERS.map((c, i) => (
            (i < 2 || cobwebLevel > 0.5) && (
              <Cobweb
                key={c}
                corner={c}
                opacity={cobwebOpacity(c)}
                showSpider={c === "tl" && weights.outcomes <= 10}
              />
            )
          ))}

        {/* Tuition vignette */}
        {whaleLevel > 0 && (
          <div
            className="absolute inset-0"
            style={{ boxShadow: `inset 0 0 90px rgba(240,179,35,${0.15 + whaleLevel * 0.2})` }}
          />
        )}

        {/* ESG stamp + leaves */}
        {pdfLevel > 0 && (
          <div
            className="absolute right-6 top-28 -rotate-12 select-none rounded-lg border-[3px] border-emerald-700/40 px-3 py-1 font-mono text-xs font-black tracking-widest text-emerald-800/55"
            style={{ opacity: 0.4 + pdfLevel * 0.5 }}
          >
            🌿 100% ESG PDF CERTIFIED™
          </div>
        )}
        {leaves.map((l) => (
          <span
            key={l.id}
            className="fx-leaf absolute text-base"
            style={{ left: l.x, top: l.y, "--dx": `${l.dx}px` }}
          >
            {l.glyph}
          </span>
        ))}

        {/* Coin pop labels */}
        {pops.map((p) => (
          <span
            key={p.id}
            className="fx-pop absolute font-mono text-sm font-black text-amber-700"
            style={{ left: p.x, top: p.y }}
          >
            {t.coinPop}
          </span>
        ))}

        {/* Hints */}
        {(cobwebLevel > 0 || crackLevel > 0) && (
          <div className="absolute bottom-3 left-1/2 hidden -translate-x-1/2 gap-2 text-[10px] font-bold text-[var(--ink-soft)] sm:flex">
            {cobwebLevel > 0 && <span className="rounded bg-[var(--paper-2)]/90 px-2 py-0.5">🕸️ {t.sweepHint}</span>}
            {crackLevel > 0 && <span className="rounded bg-[var(--paper-2)]/90 px-2 py-0.5">💥 {t.crackHint}</span>}
          </div>
        )}
      </div>

      {/* Interactive layer: coins are individually clickable; nothing else blocks the page */}
      {whaleLevel > 0 && (
        <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
          {coinSeeds.slice(0, coinCount).map((s, i) => (
            <button
              key={s.key}
              type="button"
              aria-label="Collect tuition"
              onClick={(e) => popCoin(e, i)}
              className="fx-coin pointer-events-auto absolute top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-amber-700 bg-amber-300 text-sm font-black text-amber-900 shadow-[2px_2px_0_#16130e] hover:scale-125"
              style={{ left: `${s.left}%`, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s` }}
            >
              $
            </button>
          ))}
          <div className="absolute bottom-3 right-3 rounded-md border-[2.5px] border-[var(--line)] bg-[var(--gold)] px-2.5 py-1 font-mono text-xs font-black text-[#16130e] shadow-[3px_3px_0_var(--line)]">
            💰 {t.harvested}: ${collected.toLocaleString()}k
          </div>
        </div>
      )}

      {/* Fake survey toast */}
      {survey && (
        <div className="fx-toast fixed bottom-4 left-4 z-40 w-72 rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] p-3 text-xs shadow-[4px_4px_0_var(--line)]">
          {survey === "ask" ? (
            <>
              <div className="mb-1 font-black text-[var(--red-deep)]">{t.surveyTitle}</div>
              <p className="mb-2 text-[var(--ink)]">{t.surveyBody}</p>
              <div className="flex flex-col gap-1.5">
                <button onClick={answerSurvey} className="btn-hard !min-h-0 !py-1 !text-[11px]">
                  {t.surveyA}
                </button>
                <button onClick={answerSurvey} className="btn-hard !min-h-0 !py-1 !text-[11px]">
                  {t.surveyB}
                </button>
              </div>
            </>
          ) : (
            <p className="font-bold text-[var(--ink)]">✅ {t.surveyThanks}</p>
          )}
        </div>
      )}
    </>
  );
}
