import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Sliders, RotateCcw, Share2, Check, TrendingUp, TrendingDown } from "lucide-react";
import { COPY } from "../lib/i18n";
import {
  RIG_KEYS,
  SIM_PRESETS,
  computeRigged,
  parseRigParam,
  formatRigParam,
} from "../lib/rig";
import SimulatorFX from "./SimulatorFX";

// Rig Your Own QS Ranking — now with an actual ranking.
// Sliders really re-rank all 191 schools (weighted average of editorial
// scores; mapping disclosed in-panel and in Methodology). State lives
// here, not in App, so dragging a slider never re-renders the dossier
// list. The recipe is shareable via ?rig=v,w,p,o and coexists with the
// #uni=<id> deep-link hash.
function moodFor(w) {
  if (w.vibes >= 80 && w.outcomes <= 10) return "chaos";
  if (w.outcomes >= 50) return "reality";
  if (w.pdfs >= 50 && w.pdfs >= w.whales) return "greenwash";
  if (w.whales >= 50) return "money";
  return "gold";
}

function DeltaChip({ label, value }) {
  const up = value > 0;
  const flat = value === 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded border-2 px-1.5 py-0.5 font-mono text-[11px] font-black ${
        flat
          ? "border-[var(--line-soft)] text-[var(--ink-soft)]"
          : up
            ? "border-[var(--green)] text-[var(--green)]"
            : "border-[var(--red)] text-[var(--red)]"
      }`}
      title={label}
    >
      {flat ? "±0" : up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? `+${value}` : value}
      <span className="font-sans text-[9px] font-bold uppercase opacity-70">{label}</span>
    </span>
  );
}

function RigSimulator({ universities, lang }) {
  const t = COPY[lang] || COPY.en;
  const [weights, setWeights] = useState(
    () => parseRigParam(window.location.search) || { ...SIM_PRESETS.qs },
  );
  const [activePreset, setActivePreset] = useState(() =>
    parseRigParam(window.location.search) ? null : "qs",
  );
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const tweenRef = useRef(0);

  const result = useMemo(
    () => computeRigged(universities, weights),
    [universities, weights],
  );
  const mood = moodFor(weights);

  // Keep ?rig= in sync (debounced, replaceState — no history spam,
  // hash deep links untouched).
  useEffect(() => {
    const id = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("rig", formatRigParam(weights));
      window.history.replaceState(null, "", url);
    }, 400);
    return () => clearTimeout(id);
  }, [weights]);

  const applyPreset = useCallback(
    (key) => {
      setActivePreset(key);
      const target = SIM_PRESETS[key];
      cancelAnimationFrame(tweenRef.current);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setWeights({ ...target });
        return;
      }
      const from = { ...weights };
      const start = performance.now();
      const dur = 650;
      const step = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const next = {};
        for (const k of RIG_KEYS) next[k] = from[k] + (target[k] - from[k]) * e;
        setWeights(next);
        if (p < 1) tweenRef.current = requestAnimationFrame(step);
      };
      tweenRef.current = requestAnimationFrame(step);
    },
    [weights],
  );

  useEffect(() => () => cancelAnimationFrame(tweenRef.current), []);

  const handleSlider = (key, value) => {
    cancelAnimationFrame(tweenRef.current);
    setActivePreset(null);
    setWeights((w) => ({ ...w, [key]: value }));
  };

  // FLIP: only the 10 visible rows animate between positions.
  const rowEls = useRef(new Map());
  const prevTops = useRef(new Map());
  useLayoutEffect(() => {
    const els = rowEls.current;
    const next = new Map();
    els.forEach((el, id) => {
      if (el) next.set(id, el.offsetTop);
    });
    const prev = prevTops.current;
    if (
      prev.size &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      els.forEach((el, id) => {
        if (!el || !prev.has(id)) return;
        const dy = prev.get(id) - next.get(id);
        if (!dy) return;
        el.style.transition = "none";
        el.style.transform = `translateY(${dy}px)`;
        el.style.zIndex = "2";
        requestAnimationFrame(() => {
          el.style.transition = "transform 0.45s cubic-bezier(0.2, 1.2, 0.4, 1)";
          el.style.transform = "";
          setTimeout(() => {
            el.style.zIndex = "";
          }, 460);
        });
      });
    }
    prevTops.current = next;
  }, [result]);

  const shareRecipe = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("rig", formatRigParam(weights));
    const text = `${t.rigTop10}: ${result.top10
      .slice(0, 3)
      .map((r) => `#${r.rigRank} ${r.uni.shortName}`)
      .join(" · ")} — qs.wtf`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "qs.wtf — rigged ranking", text, url: url.toString() });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url.toString());
      } else {
        throw new Error("no clipboard");
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (err) {
      if (err?.name === "AbortError") return;
      try {
        const ta = document.createElement("textarea");
        ta.value = url.toString();
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {}
    }
  };

  const verdict = t.rigVerdict({
    first: result.top10[0].uni.shortName,
    firstQs: result.top10[0].uni.qsRank,
    climber: result.climber.uni.shortName,
    climberGain: result.climber.uni.qsRank - result.climber.rigRank,
    faller: result.faller.uni.shortName,
    fallerLoss: result.faller.uni.qsRank - result.faller.rigRank,
    overlapQs: result.overlapQs,
    overlapReality: result.overlapReality,
  });

  return (
    <section id="rig" className="scroll-mt-36">
      <SimulatorFX weights={weights} overlapQs={result.overlapQs} lang={lang} />
      <div className="rig-section paper-card p-5 sm:p-7" data-mood={mood}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-4">
            <span className="sec-stamp" aria-hidden="true">
              03
            </span>
            <div>
              <h2 className="font-display flex items-center gap-2 text-[clamp(24px,3.6vw,40px)] leading-tight">
                <Sliders className="h-7 w-7 shrink-0" aria-hidden="true" />
                {t.simTitle}
              </h2>
              <p className="mt-1 max-w-2xl text-sm font-medium opacity-80">{t.simSubtitle}</p>
              <p className="mt-1 max-w-2xl text-[13px] font-black">{t.simNote}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border-[3px] border-current px-2.5 py-1 font-mono text-xs font-black">
              {t.simBS}: {result.overlapQs}/10
            </span>
            <span className="rounded-md border-[3px] border-current px-2.5 py-1 font-mono text-xs font-black">
              {t.rigOverlapReality}: {result.overlapReality}/10
            </span>
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-expanded={!collapsed}
              className="btn-hard !min-h-0 !px-3 !py-1 !text-[11px]"
            >
              {collapsed ? t.simExpand : t.simMinimize}
            </button>
          </div>
        </div>

        {!collapsed && (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {Object.keys(SIM_PRESETS).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  aria-pressed={activePreset === key}
                  className={`btn-hard !min-h-0 !px-3.5 !py-1.5 !text-[13px] ${
                    activePreset === key ? "!bg-[var(--ink)] !text-[var(--paper)]" : ""
                  }`}
                >
                  {t.simPresets[key].label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => applyPreset("qs")}
                className="ml-auto inline-flex items-center gap-1 text-[12px] font-black underline underline-offset-4"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.simReset}
              </button>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_minmax(340px,460px)]">
              {/* Sliders */}
              <div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {RIG_KEYS.map((key) => (
                    <div
                      key={key}
                      className="rounded-xl border-2 border-[var(--line)] bg-[var(--paper-2)] p-3 text-[var(--ink)] shadow-[3px_3px_0_var(--line)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-black">
                        <label htmlFor={`slider-${key}`}>{t.simSliders[key]}</label>
                        <span className="font-mono text-[var(--red-deep)]">
                          {Math.round(weights[key])}
                          <span className="opacity-60">
                            {" "}
                            → {Math.round(result.normalized[key] * 100)}%
                          </span>
                        </span>
                      </div>
                      <input
                        id={`slider-${key}`}
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(weights[key])}
                        onChange={(e) => handleSlider(key, Number(e.target.value))}
                        className="qs-range"
                      />
                      <p className="font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                        = {t.rigMapping[key]}
                      </p>
                    </div>
                  ))}
                </div>
                {result.equalWeights && (
                  <p className="mt-3 text-sm font-black text-[var(--red-deep)]">{t.rigEqual}</p>
                )}
                <p className="mt-4 border-2 border-dashed border-current px-3 py-2 text-[13px] font-black">
                  {t.simGuarantee}
                </p>
                <p className="mt-3 text-sm leading-relaxed">
                  <strong>{t.simVerdictPrefix}</strong>
                  {verdict}
                </p>
                <button type="button" onClick={shareRecipe} className="btn-hard btn-red mt-4 !text-sm">
                  {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  {copied ? t.rigShared : t.rigShare}
                </button>
              </div>

              {/* Rigged Top 10 */}
              <div className="rounded-xl border-[3px] border-[var(--line)] bg-[var(--paper-2)] p-4 text-[var(--ink)] shadow-[6px_6px_0_var(--line)]">
                <h3 className="font-display text-xl leading-none">{t.rigTop10}</h3>
                <p className="mt-1 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                  ?rig={formatRigParam(weights)}
                </p>
                <ol className="relative mt-3 divide-y divide-[var(--line-soft)]">
                  {result.top10.map((row) => (
                    <li
                      key={row.uni.id}
                      ref={(el) => {
                        if (el) rowEls.current.set(row.uni.id, el);
                        else rowEls.current.delete(row.uni.id);
                      }}
                      className="rig-row relative bg-[var(--paper-2)]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          window.location.hash = `uni=${row.uni.id}`;
                        }}
                        className="flex w-full items-center gap-3 py-2 text-left"
                        aria-label={`${row.uni.name}: rigged #${row.rigRank}, QS #${row.uni.qsRank}, Reality #${row.uni.realityRank}`}
                      >
                        <span
                          className={`font-display w-9 shrink-0 text-center text-2xl leading-none ${
                            row.rigRank === 1 ? "text-[var(--red)]" : ""
                          }`}
                        >
                          {row.rigRank}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-black">
                            {row.uni.shortName}
                            <span className="ml-2 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                              {row.score.toFixed(1)}
                            </span>
                          </span>
                          <span className="block truncate text-[11px] font-medium text-[var(--ink-soft)]">
                            {row.uni.name}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
                          <DeltaChip label={t.rigVsQs} value={row.uni.qsRank - row.rigRank} />
                          <DeltaChip
                            label={t.rigVsReality}
                            value={row.uni.realityRank - row.rigRank}
                          />
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default memo(RigSimulator);
