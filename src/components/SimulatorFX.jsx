import { useCallback, useEffect, useRef, useState } from "react";

// Slimmed-down simulator FX. The old version rained clickable coins,
// trailed ESG leaves, grew sweepable cobwebs and cracked the screen —
// none of it said anything about rankings, and all of it fought the
// compare tray on mobile. What survives is the narrative stuff:
// the fake QS reputation-survey toast at high HR-Vibes weight, and a
// critical stamp when your rigged Top 10 basically IS the QS Top 10.
const FX_COPY = {
  en: {
    surveyTitle: "📧 QS Academic Reputation Survey",
    surveyBody: "Please name 30 foreign universities you have genuinely heard of.",
    surveyA: "Copy last year's list",
    surveyB: "Pick my alma mater 30 times",
    surveyThanks: "Thank you! Your response has been weighted at 30%.",
    critical: "YOUR RIG ≈ QS. CONGRATULATIONS?",
  },
  zh: {
    surveyTitle: "📧 QS 學術聲譽問卷",
    surveyBody: "請列出 30 所你真正聽過的外國大學。",
    surveyA: "直接抄去年的名單",
    surveyB: "母校填 30 次",
    surveyThanks: "感謝填答！你的回覆已佔總排名 30% 權重。",
    critical: "你個榜 ≈ QS 本尊。恭喜？",
  },
};

export default function SimulatorFX({ weights, overlapQs = 0, lang = "en" }) {
  const t = FX_COPY[lang] || FX_COPY.en;
  const surveyOn = weights.vibes >= 70;
  const [survey, setSurvey] = useState(null); // null | "ask" | "thanks"
  const [dismissed, setDismissed] = useState(false);
  // Only haunt the simulator section itself — never cover exhibits or
  // dossier cards further down the page.
  const [rigVisible, setRigVisible] = useState(true);
  useEffect(() => {
    const el = document.getElementById("rig");
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => setRigVisible(entries.some((e) => e.isIntersecting)),
      { rootMargin: "-15% 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!surveyOn || dismissed) return;
    const first = setTimeout(() => setSurvey((s) => s || "ask"), 5000);
    const loop = setInterval(() => setSurvey((s) => s || "ask"), 30000);
    return () => {
      clearTimeout(first);
      clearInterval(loop);
    };
  }, [surveyOn, dismissed]);

  // Unanswered survey auto-dismisses instead of camping on content.
  useEffect(() => {
    if (survey !== "ask") return;
    const id = setTimeout(() => setSurvey(null), 9000);
    return () => clearTimeout(id);
  }, [survey]);

  const answerSurvey = useCallback(() => {
    setSurvey("thanks");
    setTimeout(() => setSurvey(null), 2200);
  }, []);

  const [flashKey, setFlashKey] = useState(0);
  const wasCritical = useRef(false);
  useEffect(() => {
    const crit = overlapQs >= 9;
    if (crit && !wasCritical.current) setFlashKey((k) => k + 1);
    wasCritical.current = crit;
  }, [overlapQs]);

  const shownSurvey = surveyOn && rigVisible && !dismissed ? survey : null;
  if (!shownSurvey && overlapQs < 9) return null;

  return (
    <>
      {overlapQs >= 9 && (
        <div
          key={flashKey}
          className="fx-critical pointer-events-none fixed inset-0 z-30"
          aria-hidden="true"
        >
          <div className="absolute left-1/2 top-24 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 break-words rounded border-[3px] border-[var(--red)] bg-[var(--paper-2)] px-3 py-1 text-center font-mono text-xs font-black tracking-widest text-[var(--red)]">
            ⚠ {t.critical} {overlapQs}/10
          </div>
        </div>
      )}
      {shownSurvey && (
        <div className="fx-toast fixed bottom-4 left-3 z-40 hidden w-60 max-w-[calc(100vw-6.5rem)] rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] p-2.5 text-[11px] shadow-[4px_4px_0_var(--line)] lg:block">
          {shownSurvey === "ask" ? (
            <>
              <div className="mb-1 flex items-start justify-between gap-2 font-black text-[var(--red-deep)]">
                <span>{t.surveyTitle}</span>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => {
                    setDismissed(true);
                    setSurvey(null);
                  }}
                  className="shrink-0 px-1 text-sm leading-none text-[var(--ink-soft)] hover:text-[var(--ink)]"
                >
                  ×
                </button>
              </div>
              <p className="mb-2 text-[var(--ink)]">{t.surveyBody}</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={answerSurvey} className="btn-hard !min-h-0 !py-1 !text-[11px]">
                  {t.surveyA}
                </button>
                <button type="button" onClick={answerSurvey} className="btn-hard !min-h-0 !py-1 !text-[11px]">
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
