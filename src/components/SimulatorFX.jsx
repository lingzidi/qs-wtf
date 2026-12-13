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

  useEffect(() => {
    if (!surveyOn) return;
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

  const [flashKey, setFlashKey] = useState(0);
  const wasCritical = useRef(false);
  useEffect(() => {
    const crit = overlapQs >= 9;
    if (crit && !wasCritical.current) setFlashKey((k) => k + 1);
    wasCritical.current = crit;
  }, [overlapQs]);

  const shownSurvey = surveyOn ? survey : null;
  if (!shownSurvey && overlapQs < 9) return null;

  return (
    <>
      {overlapQs >= 9 && (
        <div
          key={flashKey}
          className="fx-critical pointer-events-none fixed inset-0 z-30"
          aria-hidden="true"
        >
          <div className="absolute left-1/2 top-24 -translate-x-1/2 whitespace-nowrap rounded border-[3px] border-[var(--red)] bg-[var(--paper-2)] px-3 py-1 font-mono text-xs font-black tracking-widest text-[var(--red)]">
            ⚠ {t.critical} {overlapQs}/10
          </div>
        </div>
      )}
      {shownSurvey && (
        <div className="fx-toast fixed bottom-24 left-4 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] p-3 text-xs shadow-[4px_4px_0_var(--line)] sm:bottom-4">
          {shownSurvey === "ask" ? (
            <>
              <div className="mb-1 font-black text-[var(--red-deep)]">{t.surveyTitle}</div>
              <p className="mb-2 text-[var(--ink)]">{t.surveyBody}</p>
              <div className="flex flex-col gap-1.5">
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
