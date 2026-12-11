import { useState } from "react";
import { Sliders, AlertTriangle, Sparkles, RotateCcw } from "lucide-react";

const PRESETS = {
  qs: {
    label: "🤡 Official QS Formula",
    vibes: 45,
    whales: 25,
    pdfs: 20,
    outcomes: 10,
    verdict: "Congratulations! Imperial is #2, Melbourne beats Princeton, and CMU is #58.",
  },
  go8: {
    label: "🦘 Australian Go8 Mode",
    vibes: 30,
    whales: 45,
    pdfs: 20,
    outcomes: 5,
    verdict: "45% international cash-cow enrollment + solar panel PDFs = Top 15 globally, mate!",
  },
  reality: {
    label: "💀 Brutal Reality Mode",
    vibes: 5,
    whales: 5,
    pdfs: 5,
    outcomes: 85,
    verdict: "Actual jobs, research rigor, and ROI win. Half the QS Top 20 just got deported to #55.",
  },
};

export default function RigSliders({ mode, onSwitchMode }) {
  const [weights, setWeights] = useState(PRESETS.qs);
  const [collapsed, setCollapsed] = useState(false);

  const bullshitScore = Math.min(
    100,
    Math.round(weights.vibes * 0.8 + weights.whales * 1.1 + weights.pdfs * 0.9 - weights.outcomes * 0.5 + 20)
  );
  const clampedBS = Math.max(4, Math.min(99, bullshitScore));

  const applyPreset = (key) => {
    setWeights(PRESETS[key]);
    if (key === "reality" && mode !== "reality") onSwitchMode("reality");
    if (key !== "reality" && mode !== "delusion") onSwitchMode("delusion");
  };

  return (
    <section className="paper-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-yellow-400 text-black">
            <Sliders className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-[var(--red-deep)]">
              Rig Your Own QS Ranking™ Simulator
            </h2>
            <p className="text-[11px] text-[var(--ink-soft)]">
              Drag the sliders to see how QS turns tuition whales &amp; ESG PDFs into &ldquo;Top 15&rdquo; prestige
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-md border-[3px] border-[var(--red)] bg-[var(--paper-2)] px-2.5 py-1 font-mono text-xs font-black text-[var(--red)]">
            BULLSHIT INDEX: {clampedBS}%
          </div>
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="btn-hard !min-h-0 !px-2.5 !py-1 !text-[11px]"
          >
            {collapsed ? "Expand" : "Minimize"}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-3 space-y-3">
          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(PRESETS).map(([key, p]) => (
              <button
                key={key}
                onClick={() => applyPreset(key)}
                className="btn-hard !min-h-0 !px-2.5 !py-1 !text-xs"
              >
                {p.label}
              </button>
            ))}
            <button
              onClick={() => applyPreset("qs")}
              className="ml-auto inline-flex items-center gap-1 text-[11px] text-[var(--ink-soft)] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {/* 4 Sliders */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: "vibes", label: "📧 HR Vibes & Surveys", accent: "accent-purple-500" },
              { key: "whales", label: "🐋 Foreign Tuition Whales", accent: "accent-amber-400" },
              { key: "pdfs", label: "🌿 Sustainability PDFs", accent: "accent-teal-400" },
              { key: "outcomes", label: "💼 Actual Jobs & ROI", accent: "accent-emerald-400" },
            ].map((s) => (
              <div key={s.key} className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-2.5">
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
                  onChange={(e) =>
                    setWeights((prev) => ({
                      ...prev,
                      [s.key]: Number(e.target.value),
                      verdict:
                        s.key === "outcomes" && Number(e.target.value) > 60
                          ? "Warning: High Reality weight detected. Australian Go8 ranks are collapsing!"
                          : "QS Algorithm calibrated. Generating prestigious-looking excuses...",
                    }))
                  }
                  className="qs-range"
                />
              </div>
            ))}
          </div>

          {/* Live Verdict */}
          <div className="flex items-center gap-2 rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)]">
            {clampedBS >= 60 ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>
              <strong>LIVE VERDICT: </strong>
              {weights.verdict}
            </span>
          </div>

          <div className="mt-3 border-2 border-dashed border-[var(--red)] bg-[var(--paper-2)] px-3 py-2 text-center text-sm font-black text-[var(--red-deep)]">
            GUARANTEE: No matter how you rig the weights, the Bullshit Index
            never drops below 4% — QS&apos;s methodology is just that robust.
            (It isn&apos;t.)
          </div>
        </div>
      )}
    </section>
  );
}
