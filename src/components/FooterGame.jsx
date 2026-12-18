import { memo, useMemo, useState } from "react";
import { COPY } from "../lib/i18n";

// Footer exhibit: guess the delta. One random school, QS rank shown,
// you guess (QS − Reality), we stamp the answer. No score, no
// leaderboard, nothing stored — a guess, a stamp, done.
function pick(universities, excludeId) {
  let uni = universities[Math.floor(Math.random() * universities.length)];
  if (universities.length > 1) {
    while (uni.id === excludeId) {
      uni = universities[Math.floor(Math.random() * universities.length)];
    }
  }
  return uni;
}

function FooterGame({ universities, lang }) {
  const t = COPY[lang] || COPY.en;
  const [uniId, setUniId] = useState(() => pick(universities, null).id);
  const [guess, setGuess] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const uni = useMemo(
    () => universities.find((u) => u.id === uniId) || universities[0],
    [universities, uniId],
  );
  const delta = uni.qsRank - uni.realityRank;
  const off = Math.abs(guess - delta);
  const verdict =
    off <= 5 ? t.gameVerdictClose : off <= 25 ? t.gameVerdictMid : t.gameVerdictFar;
  const stats = useMemo(() => {
    const deltas = universities.map((u) => u.qsRank - u.realityRank);
    const abs = [...deltas].map(Math.abs).sort((a, b) => a - b);
    return {
      medianAbs: abs[Math.floor(abs.length / 2)],
      inflated: deltas.filter((d) => d < 0).length,
      robbed: deltas.filter((d) => d > 0).length,
    };
  }, [universities]);

  const again = () => {
    setUniId(pick(universities, uniId).id);
    setGuess(0);
    setRevealed(false);
  };

  return (
    <section className="relative overflow-hidden border-t-[3px] border-[var(--line)]">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <span className="sec-stamp" aria-hidden="true">
                06
              </span>
              <div className="min-w-0">
                <p className="hud !text-[var(--red)]">{t.gameKicker}</p>
                <h2 className="font-display text-[clamp(28px,4.6vw,52px)] leading-tight">
                  {t.gameTitle}
                </h2>
              </div>
            </div>
            <p className="mt-3 text-sm font-medium text-[var(--ink-soft)]">{t.gameSub}</p>

            <div className="paper-card-sm mt-5 p-4 sm:p-5">
              <p className="font-display break-words text-2xl leading-tight">
                {uni.name}{" "}
                <span className="font-mono text-base font-black text-[var(--ink-soft)]">
                  QS #{uni.qsRank} (2025)
                </span>
              </p>
              <label htmlFor="delta-guess" className="mt-4 block text-sm font-black">
                {t.gameGuess}:{" "}
                <span className="font-mono text-lg text-[var(--red-deep)]">
                  {guess > 0 ? `+${guess}` : guess}
                </span>
              </label>
              <input
                id="delta-guess"
                type="range"
                min={-120}
                max={140}
                step={1}
                value={guess}
                disabled={revealed}
                onChange={(e) => setGuess(Number(e.target.value))}
                className="qs-range"
              />
              <div className="flex justify-between font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                <span>−120</span>
                <span>0</span>
                <span>+140</span>
              </div>
              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="btn-hard btn-red mt-4 !text-sm"
                >
                  {t.gameReveal}
                </button>
              ) : (
                <div className="mt-4">
                  <p className="text-sm font-bold leading-relaxed">
                    {t.gameResult({
                      name: uni.shortName,
                      qs: uni.qsRank,
                      reality: uni.realityRank,
                      delta,
                      off,
                    })}{" "}
                    {verdict}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={again} className="btn-hard !text-sm">
                      {t.gameAgain}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        window.location.hash = `uni=${uni.id}`;
                      }}
                      className="btn-hard btn-paper !text-sm"
                    >
                      {t.gameOpen}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="paper-card-sm flex min-w-0 flex-col justify-between gap-5 p-4 sm:p-5 lg:mt-[104px]">
            <div className="text-center">
              <div className={`stamp ${revealed ? "slam" : ""} !rotate-[-6deg]`}>
                <span className="small">{t.stampTop}</span>
                <span className="big">{revealed ? (delta > 0 ? `+${delta}` : delta) : "?"}</span>
                <span className="small">{t.auditComplete}</span>
              </div>
            </div>
            <div>
              <p className="hud !text-[var(--red)]">{t.gameHowTitle}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-soft)]">
                {t.gameHowBody}
              </p>
            </div>
            <dl className="grid grid-cols-3 divide-x-2 divide-[var(--line-soft)] border-t-2 border-dashed border-[var(--line-soft)] pt-4 text-center [&>*]:min-w-0">
              <div className="px-2">
                <dd className="font-display text-3xl leading-none">±{stats.medianAbs}</dd>
                <dt className="mt-1 text-[11px] font-bold leading-snug text-[var(--ink-soft)]">
                  {t.gameMedian}
                </dt>
              </div>
              <div className="px-2">
                <dd className="font-display text-3xl leading-none text-[var(--red)]">
                  {stats.inflated}
                </dd>
                <dt className="mt-1 text-[11px] font-bold leading-snug text-[var(--ink-soft)]">
                  {t.gameInflatedShare}
                </dt>
              </div>
              <div className="px-2">
                <dd className="font-display text-3xl leading-none text-[var(--green)]">
                  {stats.robbed}
                </dd>
                <dt className="mt-1 text-[11px] font-bold leading-snug text-[var(--ink-soft)]">
                  {t.gameRobbedShare}
                </dt>
              </div>
            </dl>
          </div>
        </div>
      </div>
      <div className="audit-tape" aria-hidden="true" />
    </section>
  );
}

export default memo(FooterGame);
