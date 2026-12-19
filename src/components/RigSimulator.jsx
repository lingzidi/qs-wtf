import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Sliders, RotateCcw, Share2, Check, TrendingUp, TrendingDown, Users, Send } from "lucide-react";
import { COPY } from "../lib/i18n";
import {
  RIG_KEYS,
  SIM_PRESETS,
  computeRigged,
  parseRigParam,
  formatRigParam,
} from "../lib/rig";
import { submitCommunityWeights } from "../lib/api";
import SimulatorFX from "./SimulatorFX";
import CaptchaField from "./CaptchaField";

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
      className={`inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded border-2 px-1.5 py-0.5 font-mono text-[11px] font-black ${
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

function RigSimulator({
  universities,
  lang,
  communityWeights = null,
  onCommunityWeightsUpdated,
  onOpenUniversity,
}) {
  const t = COPY[lang] || COPY.en;
  const zh = lang === "zh";
  const [weights, setWeights] = useState(
    () => parseRigParam(window.location.search) || { ...SIM_PRESETS.qs },
  );
  const [activePreset, setActivePreset] = useState(() =>
    parseRigParam(window.location.search) ? null : "qs",
  );
  const [collapsed, setCollapsed] = useState(false);
  const [standardize, setStandardize] = useState(true);
  const [copied, setCopied] = useState(false);
  const [rightTab, setRightTab] = useState("mine"); // "mine" | "community"
  const [voteOpen, setVoteOpen] = useState(false);
  const [captcha, setCaptcha] = useState({ ready: false });
  const [captchaReset, setCaptchaReset] = useState(0);
  const [voteBusy, setVoteBusy] = useState(false);
  const [voteMsg, setVoteMsg] = useState(null); // { ok, text }
  const tweenRef = useRef(0);
  const dirtyRef = useRef(false); // user has changed the recipe

  const result = useMemo(
    () => computeRigged(universities, weights, { standardize }),
    [universities, weights, standardize],
  );
  const communityResult = useMemo(
    () =>
      communityWeights?.median
        ? computeRigged(universities, communityWeights.median, { standardize })
        : null,
    [universities, communityWeights, standardize],
  );
  const mood = moodFor(weights);

  // Keep ?rig= in sync (debounced, replaceState — no history spam,
  // hash deep links untouched).
  useEffect(() => {
    if (!dirtyRef.current) return; // never add a default ?rig= uninvited
    const id = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("rig", formatRigParam(weights));
      window.history.replaceState(null, "", url);
    }, 400);
    return () => clearTimeout(id);
  }, [weights]);

  const applyPreset = useCallback(
    (key, customTarget = null) => {
      dirtyRef.current = true;
      setActivePreset(key);
      const target = customTarget || SIM_PRESETS[key];
      if (!target) return;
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

  const handleVoteSubmit = async (e) => {
    e.preventDefault();
    if (voteBusy) return;
    setVoteBusy(true);
    setVoteMsg(null);
    try {
      const data = await submitCommunityWeights({
        vibes: Math.round(weights.vibes),
        whales: Math.round(weights.whales),
        pdfs: Math.round(weights.pdfs),
        outcomes: Math.round(weights.outcomes),
        challengeToken: captcha.challengeToken,
        challengeAnswer: captcha.challengeAnswer,
        turnstileToken: captcha.turnstileToken,
        website: captcha.website,
      });
      if (onCommunityWeightsUpdated) {
        onCommunityWeightsUpdated({
          count: data.count,
          median: data.median,
          updatedAt: data.updatedAt,
        });
      }
      setVoteMsg({
        ok: true,
        text: zh
          ? `已記錄你嘅權重！目前累積 ${data.count} 票，社群版排名已即時更新。`
          : `Weights recorded! ${data.count} community votes total — Community Rank updated live.`,
      });
      setRightTab("community");
      setVoteOpen(false);
      setCaptchaReset((n) => n + 1);
    } catch (err) {
      setVoteMsg({ ok: false, text: err.message });
      setCaptchaReset((n) => n + 1);
    } finally {
      setVoteBusy(false);
    }
  };

  useEffect(() => () => cancelAnimationFrame(tweenRef.current), []);

  const handleSlider = (key, value) => {
    dirtyRef.current = true;
    cancelAnimationFrame(tweenRef.current);
    setActivePreset(null);
    setWeights((w) => ({ ...w, [key]: value }));
  };

  // FLIP: only the 10 visible rows animate between positions.
  const rowEls = useRef(new Map());
  const prevTops = useRef(new Map());
  const lastFlipAt = useRef(0);
  const flipTimers = useRef([]);
  useLayoutEffect(() => {
    const els = rowEls.current;
    const next = new Map();
    els.forEach((el, id) => {
      if (el) next.set(id, el.offsetTop);
    });
    const prev = prevTops.current;
    const now = performance.now();
    const rapid = now - lastFlipAt.current < 140;
    lastFlipAt.current = now;
    // During a preset tween or slider drag the result changes every
    // frame; FLIP-ing each frame stacked rows half over each other.
    // Rapid updates just reorder cleanly; a settled change animates.
    if (
      prev.size &&
      !rapid &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      flipTimers.current.forEach(clearTimeout);
      flipTimers.current = [];
      els.forEach((el, id) => {
        if (!el) return;
        el.style.transition = "none";
        el.style.transform = "";
        el.style.zIndex = "";
        if (!prev.has(id)) {
          // Entering the Top 10: fade/slide in, never half-clipped.
          el.style.opacity = "0";
          el.style.transform = "translateY(8px)";
          requestAnimationFrame(() => {
            el.style.transition = "opacity 0.3s ease, transform 0.3s ease";
            el.style.opacity = "";
            el.style.transform = "";
          });
          flipTimers.current.push(
            setTimeout(() => {
              el.style.transition = "";
            }, 340),
          );
          return;
        }
        const dy = prev.get(id) - next.get(id);
        if (!dy) return;
        el.style.transform = `translateY(${dy}px)`;
        el.style.zIndex = dy > 0 ? "3" : "2";
        requestAnimationFrame(() => {
          el.style.transition = "transform 0.38s cubic-bezier(0.25, 0.8, 0.35, 1)";
          el.style.transform = "";
        });
        flipTimers.current.push(
          setTimeout(() => {
            el.style.transition = "";
            el.style.zIndex = "";
          }, 420),
        );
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
    <section id="rig" className="scroll-mt-28">
      <SimulatorFX weights={weights} overlapQs={result.overlapQs} lang={lang} />
      <div className="rig-section paper-card p-4 sm:p-7" data-mood={mood}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <span className="sec-stamp" aria-hidden="true">
              04
            </span>
            <div className="min-w-0">
              <h2 className="font-display flex flex-wrap items-center gap-2 text-[clamp(24px,3.6vw,40px)] leading-tight">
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
              {communityWeights?.median && (
                <button
                  type="button"
                  onClick={() => applyPreset("community", communityWeights.median)}
                  aria-pressed={activePreset === "community"}
                  className={`btn-hard !min-h-0 !px-3.5 !py-1.5 !text-[13px] ${
                    activePreset === "community" ? "!bg-[var(--red)] !text-white" : ""
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  {zh
                    ? `社群中位數 (${communityWeights.count} 票)`
                    : `Community Median (${communityWeights.count})`}
                </button>
              )}
              <button
                type="button"
                onClick={() => setStandardize((v) => !v)}
                aria-pressed={standardize}
                className={`btn-hard !min-h-0 !px-3 !py-1.5 !text-[12px] ${
                  standardize ? "!bg-[var(--green)] !text-white" : ""
                }`}
                title={
                  zh
                    ? "開啟後會先對四個維度做 Z-score 標準化（均值 0、標準差 1）再加權，避免變異數較大的指標暗中主導排名。"
                    : "Standardizes each factor to mean 0, SD 1 before weighting so high-variance factors don't implicitly dominate."
                }
              >
                {standardize
                  ? zh
                    ? "Z-score 標準化：開"
                    : "Z-score: ON"
                  : zh
                    ? "Z-score 標準化：關 (原始分)"
                    : "Z-score: OFF (raw)"}
              </button>
              <button
                type="button"
                onClick={() => applyPreset("qs")}
                className="inline-flex items-center gap-1 text-[12px] font-black underline underline-offset-4 sm:ml-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.simReset}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,460px)]">
              {/* Sliders */}
              <div className="min-w-0">
                <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
                  {RIG_KEYS.map((key) => (
                    <div
                      key={key}
                      className="min-w-0 rounded-xl border-2 border-[var(--line)] bg-[var(--paper-2)] p-3 text-[var(--ink)] shadow-[3px_3px_0_var(--line)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm font-black">
                        <label htmlFor={`slider-${key}`} className="min-w-0 break-words">{t.simSliders[key]}</label>
                        <span className="shrink-0 whitespace-nowrap font-mono text-[var(--red-deep)]">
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
                      <p className="break-words font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                        = {t.rigMapping[key]}
                      </p>
                      <div
                        className="mt-2 h-2.5 border-2 border-[var(--line)] bg-[var(--paper)]"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full bg-[var(--red)] transition-[width] duration-150"
                          style={{ width: `${Math.round(result.normalized[key] * 100)}%` }}
                        />
                      </div>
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
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setVoteOpen((v) => !v);
                      setVoteMsg(null);
                    }}
                    className="btn-hard btn-red !text-sm"
                  >
                    <Send className="h-4 w-4" />
                    {zh ? "提交我嘅權重（計入社群版排名）" : "Submit my weights to Community Rank"}
                  </button>
                  <button type="button" onClick={shareRecipe} className="btn-hard !text-sm">
                    {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                    {copied ? t.rigShared : t.rigShare}
                  </button>
                </div>

                {voteOpen && (
                  <form
                    onSubmit={handleVoteSubmit}
                    className="mt-3 space-y-3 rounded-xl border-2 border-[var(--line)] bg-[var(--paper-2)] p-3.5 text-[var(--ink)] shadow-[4px_4px_0_var(--line)]"
                  >
                    <p className="text-xs font-bold text-[var(--ink-soft)]">
                      {zh
                        ? "提交後會納入全站公開權重中位數，即時更新「社群版排名」同編輯版並排對照（每 IP 每日限 5 次）。"
                        : "Your weights join the public median to compute the live Community Rank alongside our Editorial Rank (max 5/day per IP)."}
                    </p>
                    <CaptchaField lang={lang} onChange={setCaptcha} resetKey={captchaReset} />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="submit"
                        disabled={voteBusy || !captcha.ready}
                        className="btn-hard btn-red !min-h-0 !px-4 !py-1.5 !text-xs"
                      >
                        {voteBusy
                          ? zh
                            ? "提交中…"
                            : "Submitting…"
                          : zh
                            ? "確認提交權重"
                            : "Confirm weight vote"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setVoteOpen(false)}
                        className="text-xs font-bold text-[var(--ink-soft)] underline underline-offset-4"
                      >
                        {zh ? "取消" : "Cancel"}
                      </button>
                    </div>
                  </form>
                )}

                {voteMsg && (
                  <p
                    className={`mt-3 rounded-lg border-2 px-3 py-2 text-xs font-bold ${
                      voteMsg.ok
                        ? "border-[var(--green)] bg-[var(--paper-2)] text-[var(--green)]"
                        : "border-[var(--red)] bg-[var(--paper-2)] text-[var(--red)]"
                    }`}
                  >
                    {voteMsg.text}
                  </p>
                )}
                <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
                  <div className="min-w-0 break-words rounded-xl border-2 border-[var(--line)] bg-[var(--paper-2)] p-3 text-[var(--ink)]">
                    <p className="hud !text-[var(--green)]">
                      {lang === "zh" ? "升得最勁（vs QS）" : "Biggest climber vs QS"}
                    </p>
                    <p className="font-display mt-1 text-xl leading-tight">
                      {result.climber.uni.shortName}{" "}
                      <span className="text-[var(--green)]">
                        +{result.climber.uni.qsRank - result.climber.rigRank}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                      QS #{result.climber.uni.qsRank} → {lang === "zh" ? "你嘅榜" : "your list"} #
                      {result.climber.rigRank} · Reality #{result.climber.uni.realityRank}
                    </p>
                  </div>
                  <div className="min-w-0 break-words rounded-xl border-2 border-[var(--line)] bg-[var(--paper-2)] p-3 text-[var(--ink)]">
                    <p className="hud !text-[var(--red)]">
                      {lang === "zh" ? "跌得最甘（vs QS）" : "Biggest faller vs QS"}
                    </p>
                    <p className="font-display mt-1 text-xl leading-tight">
                      {result.faller.uni.shortName}{" "}
                      <span className="text-[var(--red)]">
                        {result.faller.uni.qsRank - result.faller.rigRank}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                      QS #{result.faller.uni.qsRank} → {lang === "zh" ? "你嘅榜" : "your list"} #
                      {result.faller.rigRank} · Reality #{result.faller.uni.realityRank}
                    </p>
                  </div>
                </div>
                <p className="mt-3 break-words font-mono text-[11px] font-bold opacity-80">
                  {RIG_KEYS.map(
                    (key) => `${t.simSliders[key]} ${Math.round(result.normalized[key] * 100)}%`,
                  ).join(" · ")}
                </p>
              </div>

              {/* Rigged Top 10 / Community vs Editorial Side-by-Side */}
              <div className="min-w-0 rounded-xl border-[3px] border-[var(--line)] bg-[var(--paper-2)] p-3 text-[var(--ink)] shadow-[6px_6px_0_var(--line)] sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl leading-none">
                    {rightTab === "community"
                      ? zh
                        ? "社群版 TOP 10"
                        : "COMMUNITY TOP 10"
                      : t.rigTop10}
                  </h3>
                  <div className="flex rounded-full border-2 border-[var(--line)] bg-[var(--paper)] p-0.5 text-[11px] font-black">
                    <button
                      type="button"
                      onClick={() => setRightTab("mine")}
                      aria-pressed={rightTab === "mine"}
                      className={`rounded-full px-2.5 py-0.5 transition ${
                        rightTab === "mine" ? "bg-[var(--ink)] text-[var(--paper)]" : "text-[var(--ink-soft)]"
                      }`}
                    >
                      {zh ? "你嘅配方" : "Your Rig"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightTab("community")}
                      aria-pressed={rightTab === "community"}
                      className={`rounded-full px-2.5 py-0.5 transition ${
                        rightTab === "community" ? "bg-[var(--red)] text-white" : "text-[var(--ink-soft)]"
                      }`}
                    >
                      {zh
                        ? `社群版 (${communityWeights?.count || 0})`
                        : `Community (${communityWeights?.count || 0})`}
                    </button>
                  </div>
                </div>

                {rightTab === "community" ? (
                  communityResult ? (
                    <>
                      <p className="mt-1.5 break-words font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                        {zh ? "社群中位數權重：" : "Community median: "}
                        {RIG_KEYS.map(
                          (k) => `${t.simSliders[k]} ${Math.round(communityResult.normalized[k] * 100)}%`,
                        ).join(" · ")}
                      </p>
                      <ol className="relative mt-3 divide-y divide-[var(--line-soft)] overflow-hidden">
                        {communityResult.top10.map((row) => (
                          <li key={row.uni.id} className="relative bg-[var(--paper-2)]">
                            <button
                              type="button"
                              onClick={() => {
                                if (onOpenUniversity) onOpenUniversity(row.uni);
                                else window.location.hash = `uni=${row.uni.id}`;
                              }}
                              className="flex w-full items-center gap-2 py-2 text-left sm:gap-3"
                            >
                              <span
                                className={`font-display w-7 shrink-0 text-center text-2xl leading-none sm:w-9 ${
                                  row.rigRank === 1 ? "text-[var(--red)]" : ""
                                }`}
                              >
                                {row.rigRank}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block break-words text-sm font-black">
                                  {row.uni.shortName}
                                  <span className="ml-2 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                                    {row.score.toFixed(1)}
                                  </span>
                                </span>
                                <span className="block break-words text-[11px] font-medium text-[var(--ink-soft)]">
                                  {zh
                                    ? `編輯 Reality #${row.uni.realityRank} · QS #${row.uni.qsRank}`
                                    : `Editorial #${row.uni.realityRank} · QS #${row.uni.qsRank}`}
                                </span>
                              </span>
                              <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
                                <DeltaChip
                                  label={t.rigVsReality}
                                  value={row.uni.realityRank - row.rigRank}
                                />
                              </span>
                            </button>
                          </li>
                        ))}
                      </ol>
                    </>
                  ) : (
                    <div className="mt-4 rounded-lg border-2 border-dashed border-[var(--line-soft)] p-5 text-center text-xs text-[var(--ink-soft)]">
                      <p className="font-black text-[var(--ink)]">
                        {zh ? "未有社群權重投票" : "No community weight votes yet"}
                      </p>
                      <p className="mt-1">
                        {zh
                          ? "調好左邊拉桿再撳「提交我嘅權重」，成為第一個定社群中位數嘅人！"
                          : "Adjust the sliders and hit Submit my weights to cast the first public vote."}
                      </p>
                    </div>
                  )
                ) : (
                  <>
                    <p className="mt-1 break-all font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                      ?rig={formatRigParam(weights)}
                    </p>
                    <ol className="relative mt-3 divide-y divide-[var(--line-soft)] overflow-hidden">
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
                              if (onOpenUniversity) onOpenUniversity(row.uni);
                              else window.location.hash = `uni=${row.uni.id}`;
                            }}
                            className="flex w-full items-center gap-2 py-2 text-left sm:gap-3"
                            aria-label={`${row.uni.name}: rigged #${row.rigRank}, QS #${row.uni.qsRank}, Reality #${row.uni.realityRank}`}
                          >
                            <span
                              className={`font-display w-7 shrink-0 text-center text-2xl leading-none sm:w-9 ${
                                row.rigRank === 1 ? "text-[var(--red)]" : ""
                              }`}
                            >
                              {row.rigRank}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-sm font-black">
                                {row.uni.shortName}
                                <span className="ml-2 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                                  {row.score.toFixed(1)}
                                </span>
                              </span>
                              <span className="block break-words text-[11px] font-medium text-[var(--ink-soft)]">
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
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default memo(RigSimulator);
