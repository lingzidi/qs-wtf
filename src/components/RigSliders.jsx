import { useState } from "react";
import { Sliders, AlertTriangle, Sparkles, RotateCcw } from "lucide-react";
import { COPY } from "../lib/i18n";

export const SIM_PRESETS = {
  qs: { vibes: 45, whales: 25, pdfs: 20, outcomes: 10 },
  go8: { vibes: 35, whales: 70, pdfs: 65, outcomes: 5 },
  reality: { vibes: 5, whales: 5, pdfs: 5, outcomes: 85 },
  chaos: { vibes: 95, whales: 80, pdfs: 70, outcomes: 0 },
};

export function calcBullshitScore(weights) {
  const raw = Math.round(
    weights.vibes * 0.8 +
      weights.whales * 1.1 +
      weights.pdfs * 0.9 -
      weights.outcomes * 0.5 +
      20
  );
  return Math.max(4, Math.min(99, raw));
}

export default function RigSliders({ weights, onChangeWeights, bullshitScore, lang = "en" }) {
  const [collapsed, setCollapsed] = useState(false);
  const [activePresetKey, setActivePresetKey] = useState("qs");
  const t = COPY[lang] || COPY.en;

  const applyPreset = (key) => {
    setActivePresetKey(key);
    onChangeWeights({ ...SIM_PRESETS[key] });
  };

  const handleSlider = (key, value) => {
    setActivePresetKey(null);
    onChangeWeights({ ...weights, [key]: value });
  };

  const hasCracks = weights.vibes >= 55 || bullshitScore >= 76;
  const hasCobwebs = weights.outcomes <= 25;
  const hasWhales = weights.whales >= 50;
  const hasPdfs = weights.pdfs >= 50;

  const liveVerdict = activePresetKey
    ? t.simPresets[activePresetKey].verdict
    : weights.outcomes > 60
    ? lang === "zh"
      ? "警告：偵測到高現實權重，澳洲八大排名正在集體崩盤！"
      : "Warning: High Reality weight detected. Australian Go8 ranks are collapsing!"
    : hasCracks && hasCobwebs
    ? lang === "zh"
      ? "極度荒謬：畫面已裂開且圖書館長滿蜘蛛網，恭喜獲得 QS 五星認證！"
      : "Maximum absurdity: screen shattered and library covered in cobwebs. Congrats on 5 QS Stars!"
    : lang === "zh"
    ? "QS 演算法校準完成，正在產生看起來很權威的藉口..."
    : "QS Algorithm calibrated. Generating prestigious-looking excuses...";

  return (
    <section className="paper-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-yellow-400 text-black">
            <Sliders className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-[var(--red-deep)]">
              {t.simTitle}
            </h2>
            <p className="text-[11px] text-[var(--ink-soft)]">{t.simSubtitle}</p>
            <p className="text-[11px] font-bold text-[var(--ink-soft)]">{t.simNote}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-md border-[3px] border-[var(--red)] bg-[var(--paper-2)] px-2.5 py-1 font-mono text-xs font-black text-[var(--red)]">
            {t.simBS}: {bullshitScore}%
          </div>
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="btn-hard !min-h-0 !px-2.5 !py-1 !text-[11px]"
          >
            {collapsed ? t.simExpand : t.simMinimize}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-3 space-y-3">
          {/* Presets — never switches Delusion/Reality mode */}
          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(SIM_PRESETS).map((key) => (
              <button
                key={key}
                onClick={() => applyPreset(key)}
                className={`btn-hard !min-h-0 !px-2.5 !py-1 !text-xs ${
                  activePresetKey === key ? "!bg-[var(--gold)] !text-[#16130e]" : ""
                }`}
              >
                {t.simPresets[key].label}
              </button>
            ))}
            <button
              onClick={() => applyPreset("qs")}
              className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ink-soft)] hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3 w-3" />
              {t.simReset}
            </button>
          </div>

          {/* 4 Sliders */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: "vibes", label: t.simSliders.vibes },
              { key: "whales", label: t.simSliders.whales },
              { key: "pdfs", label: t.simSliders.pdfs },
              { key: "outcomes", label: t.simSliders.outcomes },
            ].map((s) => (
              <div
                key={s.key}
                className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-2.5"
              >
                <div className="mb-1 flex items-center justify-between text-xs font-bold">
                  <label htmlFor={`slider-${s.key}`} className="text-[var(--ink)]">
                    {s.label}
                  </label>
                  <span className="font-mono text-[var(--red-deep)]">{weights[s.key]}%</span>
                </div>
                <input
                  id={`slider-${s.key}`}
                  type="range"
                  min={0}
                  max={100}
                  value={weights[s.key]}
                  onChange={(e) => handleSlider(s.key, Number(e.target.value))}
                  className="qs-range"
                />
              </div>
            ))}
          </div>

          {/* Active Page FX Indicators */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black">
            {hasCracks && (
              <span className="rounded border-2 border-[var(--red)] bg-[var(--paper-2)] px-2 py-0.5 text-[var(--red-deep)]">
                {t.simEffects.cracks}
              </span>
            )}
            {hasCobwebs && (
              <span className="rounded border-2 border-[var(--line)] bg-[var(--paper-2)] px-2 py-0.5 text-[var(--ink)]">
                {t.simEffects.cobwebs}
              </span>
            )}
            {hasWhales && (
              <span className="rounded border-2 border-amber-500 bg-amber-100 px-2 py-0.5 text-amber-900">
                {t.simEffects.whales}
              </span>
            )}
            {hasPdfs && (
              <span className="rounded border-2 border-emerald-600 bg-emerald-100 px-2 py-0.5 text-emerald-900">
                {t.simEffects.pdfs}
              </span>
            )}
            {!hasCracks && !hasCobwebs && !hasWhales && !hasPdfs && (
              <span className="rounded border-2 border-emerald-700 bg-emerald-50 px-2 py-0.5 text-emerald-800">
                {t.simEffects.clean}
              </span>
            )}
          </div>

          {/* Live Verdict */}
          <div className="flex items-center gap-2 rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]">
            {bullshitScore >= 60 ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
            ) : (
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span>
              <strong>{t.simVerdictPrefix}</strong>
              {liveVerdict}
            </span>
          </div>

          <div className="mt-3 border-2 border-dashed border-[var(--red)] bg-[var(--paper-2)] px-3 py-2 text-center text-sm font-black text-[var(--red-deep)]">
            {t.simGuarantee}
          </div>
        </div>
      )}
    </section>
  );
}
