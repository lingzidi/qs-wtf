import { memo, useCallback, useMemo, useState } from "react";
import { Swords, Shuffle, Trophy, TrendingUp, Flame } from "lucide-react";
import { submitDuelVote } from "../lib/api";

function pickPair(universities, excludeIds = []) {
  if (!universities || universities.length < 2) return [null, null];
  const pool = universities.filter((u) => !excludeIds.includes(u.id));
  const src = pool.length >= 2 ? pool : universities;
  const a = src[Math.floor(Math.random() * src.length)];
  // 60% close-tier matchup for sharper debates, 40% wide open across all 191
  const closeMode = Math.random() < 0.6;
  let candidates = src.filter((u) => u.id !== a.id);
  if (closeMode) {
    const nearby = candidates.filter(
      (u) => Math.abs(u.realityRank - a.realityRank) <= 35 || Math.abs(u.qsRank - a.qsRank) <= 35,
    );
    if (nearby.length > 0) candidates = nearby;
  }
  const b = candidates[Math.floor(Math.random() * candidates.length)];
  return [a, b];
}

function SchoolDuel({ universities, lang = "en", duelData, onDuelUpdated, onOpenUniversity }) {
  const zh = lang === "zh";
  const [pair, setPair] = useState(() => pickPair(universities));
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState(null); // { winnerId, loserId, delta }
  const [error, setError] = useState("");
  const [boardTab, setBoardTab] = useState("elo"); // "elo" | "vsQs" | "vsReality"

  const uniById = useMemo(() => {
    const m = new Map();
    for (const u of universities) m.set(u.id, u);
    return m;
  }, [universities]);

  const ratingsMap = useMemo(() => {
    const m = new Map();
    for (const r of duelData?.ratings || []) m.set(r.uniId, r);
    return m;
  }, [duelData]);

  // Rank all schools that have at least 1 match by Elo
  const eloRanked = useMemo(() => {
    const rows = (duelData?.ratings || [])
      .map((r) => ({ ...r, uni: uniById.get(r.uniId) }))
      .filter((r) => Boolean(r.uni));
    rows.sort((a, b) => b.elo - a.elo || b.matches - a.matches);
    return rows.map((r, i) => ({ ...r, eloRank: i + 1 }));
  }, [duelData, uniById]);

  const boardRows = useMemo(() => {
    const copy = [...eloRanked];
    if (boardTab === "vsQs") {
      copy.sort((a, b) => (b.uni.qsRank - b.eloRank) - (a.uni.qsRank - a.eloRank));
    } else if (boardTab === "vsReality") {
      copy.sort((a, b) => (b.uni.realityRank - b.eloRank) - (a.uni.realityRank - a.eloRank));
    }
    return copy.slice(0, 10);
  }, [eloRanked, boardTab]);

  const nextPair = useCallback(() => {
    const [a, b] = pair;
    setLastResult(null);
    setError("");
    setPair(pickPair(universities, [a?.id, b?.id].filter(Boolean)));
  }, [pair, universities]);

  const handlePick = async (winner, loser) => {
    if (busy || !winner || !loser) return;
    setBusy(true);
    setError("");
    try {
      const res = await submitDuelVote(winner.id, loser.id);
      setLastResult({ winnerId: winner.id, loserId: loser.id, delta: res.delta });
      if (onDuelUpdated) onDuelUpdated(res);
      setTimeout(() => {
        setPair(pickPair(universities, [winner.id, loser.id]));
        setLastResult(null);
        setBusy(false);
      }, 650);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const [left, right] = pair;

  return (
    <section id="duel" className="scroll-mt-28">
      <div className="paper-card p-4 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <span className="sec-stamp" aria-hidden="true">
              05
            </span>
            <div className="min-w-0">
              <h2 className="font-display flex flex-wrap items-center gap-2 text-[clamp(24px,3.6vw,40px)] leading-tight">
                <Swords className="h-7 w-7 shrink-0 text-[var(--red)]" aria-hidden="true" />
                {zh ? "學校正面對決 · 社群 Elo 榜" : "Head-to-Head Duel · Community Elo"}
              </h2>
              <p className="mt-1 max-w-2xl text-sm font-medium text-[var(--ink-soft)]">
                {zh
                  ? "隨機兩間大學二揀一：如果你要真金白銀交學費讀四年，邊間更值得？每票真數據累積做 Elo 評分，邊間俾 QS 或編輯低估一目了然。"
                  : "Two random schools, one honest choice: if you're paying tuition for four years, which is the stronger pick? Every vote updates a live Elo leaderboard."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border-[2.5px] border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 font-mono text-xs font-black">
              {zh
                ? `累積對決：${duelData?.totalVotes || 0} 票`
                : `TOTAL DUELS: ${duelData?.totalVotes || 0}`}
            </span>
            <button
              type="button"
              onClick={nextPair}
              disabled={busy}
              className="btn-hard !min-h-0 !px-3 !py-1.5 !text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" />
              {zh ? "換一組" : "Skip pair"}
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,1fr)]">
          {/* Arena */}
          <div className="flex flex-col justify-between gap-4">
            {left && right && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { uni: left, other: right },
                  { uni: right, other: left },
                ].map(({ uni, other }) => {
                  const rating = ratingsMap.get(uni.id);
                  const isWinner = lastResult?.winnerId === uni.id;
                  const isLoser = lastResult?.loserId === uni.id;
                  return (
                    <div
                      key={uni.id}
                      className={`flex flex-col justify-between rounded-xl border-[3px] p-4 transition-all ${
                        isWinner
                          ? "border-[var(--green)] bg-[var(--paper)] shadow-[5px_5px_0_var(--green)]"
                          : isLoser
                            ? "border-[var(--line-soft)] bg-[var(--paper)] opacity-70"
                            : "border-[var(--line)] bg-[var(--paper)] shadow-[5px_5px_0_var(--line)]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                          <span>{uni.country}</span>
                          <span>
                            {rating ? `Elo ${rating.elo} (${rating.wins}W-${rating.losses}L)` : "Elo 1500"}
                          </span>
                        </div>
                        <h3 className="font-display mt-2 text-2xl leading-tight">{uni.shortName}</h3>
                        <p className="mt-0.5 text-xs font-semibold text-[var(--ink-soft)]">{uni.name}</p>

                        <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[11px] font-black">
                          <span className="rounded border-2 border-[var(--line-soft)] bg-[var(--paper-2)] px-2 py-0.5">
                            QS #{uni.qsRank}
                          </span>
                          <span className="rounded border-2 border-[var(--red)] bg-[var(--paper-2)] px-2 py-0.5 text-[var(--red)]">
                            Reality #{uni.realityRank}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center font-mono text-[11px]">
                          <div className="rounded border border-[var(--line-soft)] bg-[var(--paper-2)] p-1.5">
                            <div className="text-[10px] text-[var(--ink-soft)]">ROI</div>
                            <div className="font-black">{uni.reality.metrics.roi}</div>
                          </div>
                          <div className="rounded border border-[var(--line-soft)] bg-[var(--paper-2)] p-1.5">
                            <div className="text-[10px] text-[var(--ink-soft)]">{zh ? "研究" : "Rigor"}</div>
                            <div className="font-black">{uni.reality.metrics.researchRigor}</div>
                          </div>
                          <div className="rounded border border-[var(--line-soft)] bg-[var(--paper-2)] p-1.5">
                            <div className="text-[10px] text-[var(--ink-soft)]">{zh ? "就業" : "Jobs"}</div>
                            <div className="font-black">{uni.reality.metrics.jobMarket}</div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePick(uni, other)}
                          className={`btn-hard w-full justify-center !text-sm ${
                            isWinner ? "!bg-[var(--green)] !text-white" : "btn-red"
                          }`}
                        >
                          {isWinner
                            ? zh
                              ? `勝出！+${lastResult.delta} Elo`
                              : `Winner! +${lastResult.delta} Elo`
                            : isLoser
                              ? `-${lastResult.delta} Elo`
                              : zh
                                ? `我揀 ${uni.shortName}`
                                : `Pick ${uni.shortName}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {error && (
              <p className="rounded-lg border-2 border-[var(--red)] bg-[var(--paper)] px-3 py-2 text-xs font-bold text-[var(--red)]">
                {error}
              </p>
            )}

            <p className="text-xs text-[var(--ink-soft)]">
              {zh
                ? "計分方式：標準 Elo（起始 1500，K=24）。每小時每 IP 限 80 票防刷榜。"
                : "Scoring: standard Elo (base 1500, K=24). Rate-limited to 80 votes/hour per IP to stop brigading."}
            </p>
          </div>

          {/* Elo Leaderboard */}
          <div className="min-w-0 rounded-xl border-[3px] border-[var(--line)] bg-[var(--paper)] p-3.5 shadow-[6px_6px_0_var(--line)] sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display flex items-center gap-1.5 text-lg leading-none">
                <Trophy className="h-4 w-4 text-[var(--red)]" />
                {zh ? "即時 Elo 榜" : "Live Elo Board"}
              </h3>
              <div className="flex flex-wrap rounded-full border-2 border-[var(--line)] bg-[var(--paper-2)] p-0.5 text-[11px] font-black">
                {[
                  { id: "elo", label: zh ? "總榜" : "Top Elo", icon: Flame },
                  { id: "vsQs", label: zh ? "QS 低估" : "vs QS", icon: TrendingUp },
                  { id: "vsReality", label: zh ? "編輯低估" : "vs Edit", icon: TrendingUp },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBoardTab(tab.id)}
                    aria-pressed={boardTab === tab.id}
                    className={`rounded-full px-2 py-0.5 transition ${
                      boardTab === tab.id ? "bg-[var(--ink)] text-[var(--paper)]" : "text-[var(--ink-soft)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {boardRows.length === 0 ? (
              <div className="mt-4 rounded-lg border-2 border-dashed border-[var(--line-soft)] p-6 text-center text-xs text-[var(--ink-soft)]">
                <p className="font-black text-[var(--ink)]">
                  {zh ? "未有對決記錄" : "No duels recorded yet"}
                </p>
                <p className="mt-1">
                  {zh
                    ? "撳左邊任何一間學校投第一票，Elo 榜就會即時開始計分！"
                    : "Pick a school on the left to cast the first Elo vote."}
                </p>
              </div>
            ) : (
              <ol className="mt-3 divide-y divide-[var(--line-soft)]">
                {boardRows.map((row, idx) => {
                  const diffQs = row.uni.qsRank - row.eloRank;
                  const diffEd = row.uni.realityRank - row.eloRank;
                  return (
                    <li key={row.uniId}>
                      <button
                        type="button"
                        onClick={() => onOpenUniversity && onOpenUniversity(row.uni)}
                        className="flex w-full items-center gap-2 py-2 text-left hover:bg-[var(--paper-2)]"
                      >
                        <span className="font-display w-6 shrink-0 text-center text-lg">
                          {boardTab === "elo" ? row.eloRank : idx + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-black">{row.uni.shortName}</span>
                          <span className="block font-mono text-[10px] font-bold text-[var(--ink-soft)]">
                            {row.wins}W-{row.losses}L · QS #{row.uni.qsRank} · Reality #{row.uni.realityRank}
                          </span>
                        </span>
                        <span className="shrink-0 text-right font-mono text-xs font-black">
                          <span className="block text-[var(--ink)]">{row.elo}</span>
                          <span
                            className={`block text-[10px] ${
                              (boardTab === "vsReality" ? diffEd : diffQs) > 0
                                ? "text-[var(--green)]"
                                : "text-[var(--red)]"
                            }`}
                          >
                            {boardTab === "vsReality"
                              ? `${diffEd > 0 ? "+" : ""}${diffEd} vs Ed`
                              : `${diffQs > 0 ? "+" : ""}${diffQs} vs QS`}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(SchoolDuel);
