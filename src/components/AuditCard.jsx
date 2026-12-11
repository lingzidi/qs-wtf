import { useState } from "react";
import {
  MessageSquareWarning,
  Share2,
  Eye,
  Check,
  Send,
  TrendingUp,
  TrendingDown,
  Minus,
  Award,
  Scale,
} from "lucide-react";
import { countsFor } from "../lib/votes";
import { highlightParts } from "../lib/search";

function StatPill({ label, value, barColor }) {
  return (
    <div className="rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper)] p-2">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[var(--ink-soft)]">{label}</span>
        <span className="font-mono font-black text-[var(--ink)]">{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--line-soft)]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function Highlighted({ text, query, active }) {
  if (!active || !query) return text;
  return (
    <>
      {highlightParts(text, query).map((p, i) =>
        p.hit ? (
          <mark key={i} className="hl">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export default function AuditCard({
  uni,
  mode,
  lang = "en",
  votes,
  onToggleVote,
  userComments,
  onAddComment,
  compareSelected,
  onToggleCompare,
  match,
  query,
}) {
  const zh = lang === "zh";
  const [expanded, setExpanded] = useState(false);
  const [peekOtherMode, setPeekOtherMode] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [copied, setCopied] = useState(false);

  const activeMode = peekOtherMode
    ? mode === "reality"
      ? "delusion"
      : "reality"
    : mode;

  const isReality = activeMode === "reality";
  const content = isReality ? uni.reality : uni.delusion;
  const delta = uni.qsRank - uni.realityRank; // + = snubbed, - = inflated
  const allComments = [...uni.comments, ...(userComments || [])];
  const counts = countsFor(uni, votes || {});
  const myVote = (votes?.[uni.id] || { accurate: 0, copium: 0 });
  const matchField = match?.field || "";

  // Satirical stamp text
  let stampText = zh ? "排名公道" : "FAIR RANK";
  if (delta <= -15) stampText = zh ? `🚨 灌水警報 (${delta})` : `🚨 FRAUD ALERT (${delta})`;
  else if (delta < 0) stampText = zh ? `📉 膨脹 (${delta})` : `📉 INFLATED (${delta})`;
  else if (delta >= 20) stampText = zh ? `🐐 嚴重低估 (+${delta})` : `🐐 ROBBED (+${delta})`;
  else if (delta > 0) stampText = zh ? `📈 被低估 (+${delta})` : `📈 UNDERRATED (+${delta})`;

  const clownPct =
    delta < 0
      ? Math.min(99, Math.abs(delta) * 2 + 25)
      : delta > 20
        ? Math.min(99, delta + 15)
        : Math.max(5, 20 - Math.abs(delta));

  const handleShare = async () => {
    const rankLine = isReality
      ? `QS #${uni.qsRank} → Reality #${uni.realityRank} (${delta > 0 ? `+${delta}` : delta})`
      : `Delusion #${uni.delusionRank} (QS #${uni.qsRank} / Reality #${uni.realityRank})`;
    const url = `https://qs.wtf/#uni=${uni.id}`;
    const text = `🚨 QS AUDIT: ${uni.name} | ${rankLine} — "${content.headline}"`;
    // Deep link first: the URL opens straight to this school's card.
    // Native share sheet when available, clipboard copy as fallback.
    try {
      if (navigator.share) {
        await navigator.share({ title: `qs.wtf — ${uni.name}`, text, url });
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${text} | ${url}`);
      } else {
        throw new Error("no clipboard");
      }
    } catch (err) {
      if (err?.name === "AbortError") return; // user dismissed the share sheet
      try {
        const ta = document.createElement("textarea");
        ta.value = `${text} | ${url}`;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        return;
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(uni.id, trimmed);
    setCommentText("");
  };

  const receiptsId = `receipts-${uni.id}`;

  return (
    <article
      id={`uni-${uni.id}`}
      className="reveal paper-card-sm scroll-mt-24 overflow-hidden transition-shadow hover:shadow-[8px_8px_0_var(--line)]"
    >
      {/* Top Dossier Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[var(--line)] bg-[var(--sand-soft)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`flex items-baseline gap-1.5 rounded-md border-2 border-[var(--line)] px-3 py-1 font-black ${
              isReality ? "bg-[var(--gold)] text-[#16130e]" : "bg-[var(--red)] text-white"
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-80">
              {isReality ? "REALITY" : "DELUSION"}
            </span>
            {/* Rank flips with a count-up-style animation on mode switch. */}
            <span key={activeMode} className="rank-flip text-lg leading-none">
              #{isReality ? uni.realityRank : uni.delusionRank}
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper-2)] px-2.5 py-1 text-xs font-bold text-[var(--ink)]">
            {isReality ? (
              <>
                <span
                  className={
                    delta === 0
                      ? "text-[var(--ink-soft)]"
                      : "text-[var(--ink-soft)] line-through"
                  }
                >
                  QS #{uni.qsRank}
                </span>
                <span>→</span>
                <span>#{uni.realityRank}</span>
              </>
            ) : (
              <>
                <Award className="h-3.5 w-3.5 text-[var(--red)]" />
                <span>
                  QS Official: #{uni.qsRank} • Reality: #{uni.realityRank}
                </span>
              </>
            )}
          </div>

          <span className="rounded bg-[var(--line)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--paper)]">
            {uni.country}
          </span>

          {match?.reason && (
            <span className="rounded-full border-2 border-[var(--gold)] bg-[var(--gold)]/20 px-2 py-0.5 text-[11px] font-black text-[var(--ink)]">
              {match.reason}
            </span>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded border-[3px] border-[var(--red)] px-2.5 py-0.5 text-xs font-black tracking-wide text-[var(--red)] ${
            delta >= 20 ? "rotate-1" : delta <= -15 ? "-rotate-1" : ""
          }`}
        >
          {delta > 0 ? (
            <TrendingUp className="h-3.5 w-3.5" />
          ) : delta < 0 ? (
            <TrendingDown className="h-3.5 w-3.5" />
          ) : (
            <Minus className="h-3.5 w-3.5" />
          )}
          {stampText}
        </span>
      </div>

      {/* Main Dossier Body */}
      <div className="p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg tracking-tight text-[var(--ink)] sm:text-xl">
              <Highlighted text={uni.name} query={query} active={matchField === "name" || matchField === "shortName"} />
            </h3>
            <span className="rounded-full border-2 border-[var(--line-soft)] bg-[var(--sand-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink)]">
              {content.flair}
            </span>
          </div>
          <div className="font-mono text-[11px] font-bold text-[var(--ink-soft)]">
            {delta < 0
              ? `🤡 QS Cap Level: ${clownPct}%`
              : delta > 20
                ? `🚨 Snub Severity: ${clownPct}%`
                : `⚖️ Accuracy: ${100 - clownPct}%`}
          </div>
        </div>

        <p className="mb-2 text-sm font-extrabold text-[var(--red-deep)] sm:text-base">
          &ldquo;
          <Highlighted
            text={content.headline}
            query={query}
            active={matchField.endsWith("headline")}
          />
          &rdquo;
        </p>

        {uni.honors?.summary && (
          <div className="mb-2.5 flex items-center gap-2 truncate rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)]">
            <span className="truncate">{uni.honors.summary}</span>
          </div>
        )}

        <div className="mb-3.5 rounded-lg border-l-4 border-[var(--red)] bg-[var(--sand-soft)] p-3 text-sm leading-relaxed text-[var(--ink)]">
          <span className="mr-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--ink-soft)]">
            {isReality ? (zh ? "稽核毒舌：" : "AUDIT VERDICT:") : (zh ? "招生簡章吹牛：" : "BROCHURE CLAIM:")}
          </span>
          <Highlighted text={isReality ? content.roast : content.pitch} query={query} active={matchField === "reality.roast"} />
        </div>

        <div className="mb-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {isReality ? (
            <>
              <StatPill label={zh ? "學費性價比" : "Tuition ROI"} value={content.metrics.roi} barColor="bg-emerald-500" />
              <StatPill label={zh ? "研究硬實力" : "Research Rigor"} value={content.metrics.researchRigor} barColor="bg-sky-500" />
              <StatPill label={zh ? "就業市場" : "Job Market"} value={content.metrics.jobMarket} barColor="bg-amber-500" />
              <StatPill label={zh ? "身心／天氣" : "Sanity / Weather"} value={content.metrics.mentalHealth} barColor="bg-rose-500" />
            </>
          ) : (
            <>
              <StatPill label={zh ? "HR 體感" : "HR Vibes"} value={content.metrics.academicRep} barColor="bg-purple-500" />
              <StatPill label={zh ? "問卷灌水" : "Survey Clout"} value={content.metrics.employerRep} barColor="bg-fuchsia-500" />
              <StatPill label={zh ? "國際學費大戶" : "Intl Cash Cows"} value={content.metrics.intlRatio} barColor="bg-amber-500" />
              <StatPill label={zh ? "ESG 報告" : "ESG PDFs"} value={content.metrics.sustainability} barColor="bg-teal-500" />
            </>
          )}
        </div>

        {/* Votes — start at 0, persistent in this browser only, with a % bar.
            No seed tally: the old karma / karma*0.18 starting numbers were
            invented, so they were removed. */}
        <div className="mb-3 rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onToggleVote(uni.id, "accurate")}
              aria-pressed={myVote.accurate > 0}
              className={`inline-flex items-center gap-1.5 rounded-md border-2 px-2.5 py-1 text-xs font-bold transition ${
                myVote.accurate > 0
                  ? "border-emerald-600 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                  : "border-[var(--line-soft)] bg-[var(--paper-2)] text-[var(--ink)] hover:border-emerald-600"
              }`}
            >
              <span>{zh ? "💀 說得太對" : "💀 Dead Accurate"}</span>
              <span className="font-mono text-[11px] opacity-80">
                {counts.accurate.toLocaleString()}
              </span>
            </button>
            <button
              onClick={() => onToggleVote(uni.id, "copium")}
              aria-pressed={myVote.copium > 0}
              className={`inline-flex items-center gap-1.5 rounded-md border-2 px-2.5 py-1 text-xs font-bold transition ${
                myVote.copium > 0
                  ? "border-purple-600 bg-purple-500/20 text-purple-700 dark:text-purple-300"
                  : "border-[var(--line-soft)] bg-[var(--paper-2)] text-[var(--ink)] hover:border-purple-600"
              }`}
            >
              <span>{zh ? "🤡 純屬嘴硬" : "🤡 Pure Copium"}</span>
              <span className="font-mono text-[11px] opacity-80">
                {counts.copium.toLocaleString()}
              </span>
            </button>
            <span className="ml-auto font-mono text-[11px] font-bold text-[var(--ink-soft)]">
              {zh
                ? `${counts.accuratePct}% 認同中肯 · 共 ${counts.total.toLocaleString()} 票`
                : `${counts.accuratePct}% say Dead Accurate · ${counts.total.toLocaleString()} votes`}
            </span>
          </div>
          <div
            className="mt-2 flex h-2 w-full overflow-hidden rounded-full border border-[var(--line-soft)]"
            role="img"
            aria-label={`${counts.accuratePct}% Dead Accurate, ${100 - counts.accuratePct}% Pure Copium`}
          >
            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${counts.accuratePct}%` }} />
            <div className="h-full flex-1 bg-purple-500 transition-all duration-500" />
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-soft)]">
            {zh
              ? "投票從 0 開始。你的點擊只儲存在本機瀏覽器，不會上傳，所以這裡的票數就是你自己的票，不是全站統計。"
              : "Votes start at 0. Your clicks are saved in your browser only and never uploaded — so these totals are yours, not a global count."}
          </p>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--line-soft)] pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-controls={receiptsId}
              className="btn-hard !min-h-0 !px-2.5 !py-1 !text-xs"
            >
              <MessageSquareWarning className="h-3.5 w-3.5" />
              <span>{zh ? `實證 & 吐槽 (${allComments.length})` : `Receipts (${allComments.length})`}</span>
            </button>

            <button
              onClick={() => setPeekOtherMode((v) => !v)}
              aria-pressed={peekOtherMode}
              className="btn-hard !min-h-0 !px-2.5 !py-1 !text-xs"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>
                {peekOtherMode
                  ? zh ? "恢復" : "Reset"
                  : isReality
                  ? zh ? "看幻覺版" : "See Delusion"
                  : zh ? "看現實版" : "See Reality"}
              </span>
            </button>

            <button
              onClick={() => onToggleCompare(uni)}
              aria-pressed={compareSelected}
              className={`btn-hard !min-h-0 !px-2.5 !py-1 !text-xs ${compareSelected ? "!bg-[var(--gold)] !text-[#16130e]" : ""}`}
            >
              <Scale className="h-3.5 w-3.5" />
              <span>{compareSelected ? (zh ? "已選比對 ✓" : "In compare ✓") : (zh ? "比對" : "Compare")}</span>
            </button>

            <button
              onClick={handleShare}
              className="btn-hard !min-h-0 !px-2.5 !py-1 !text-xs"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-600">{zh ? "已複製" : "Copied"}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{zh ? "分享" : "Share"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Receipts Drawer — keyboard accessible (aria-expanded above). */}
        {expanded && (
          <div id={receiptsId} role="region" aria-label={`Receipts for ${uni.name}`} className="mt-3 space-y-3 rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-3">
            {uni.honors && (
              <div className="rounded-lg border-2 border-[var(--gold)] bg-[var(--paper-2)] p-3 text-xs">
                <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-[var(--red-deep)]">
                  {zh ? "🏛️ 歷史底蘊與硬核實證" : "🏛️ Historical Pedigree & Hard Receipts"}
                </div>
                <div className="space-y-1.5 text-[var(--ink)]">
                  <div>
                    <span className="font-bold text-[var(--ink-soft)]">
                      {zh ? "重大獎項：" : "Awards & Medals: "}
                    </span>
                    <span>{uni.honors.awards}</span>
                  </div>
                  <div>
                    <span className="font-bold text-[var(--ink-soft)]">
                      {zh ? "代表校友與貢獻：" : "Notable Alumni / Impact: "}
                    </span>
                    <span>{uni.honors.alumni}</span>
                  </div>
                  <div>
                    <span className="font-bold text-[var(--ink-soft)]">
                      {zh ? "他榜對照：" : "Other Rankings: "}
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">{uni.honors.benchmark}</span>
                  </div>
                  {uni.sources?.length > 0 && (
                    <div>
                      <span className="font-bold text-[var(--ink-soft)]">
                        {zh ? "參考來源：" : "Sources: "}
                      </span>
                      <span className="space-x-2">
                        {uni.sources.map((s) => (
                          <a
                            key={s.url}
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-[var(--red-deep)] underline underline-offset-2"
                          >
                            {s.label}
                          </a>
                        ))}
                      </span>
                      <span className="block text-[11px] text-[var(--ink-soft)]">
                        {zh
                          ? "以上為編輯參考的公開榜單頁面，不是逐校拉取的數據。"
                          : "Reference benchmark indexes the editors consulted — not per-school data pulls."}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div>
              <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-[var(--ink-soft)]">
                {zh ? "匿名校內爆料與吐槽" : "Anonymous Campus Receipts & Roasts"}
              </div>
              <form onSubmit={handleCommentSubmit} className="mb-3 flex gap-2">
                <label htmlFor={`roast-${uni.id}`} className="sr-only">
                  Drop a roast on {uni.shortName}
                </label>
                <input
                  id={`roast-${uni.id}`}
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={zh ? `吐槽 ${uni.shortName}（QS #${uni.qsRank}）...` : `Drop a roast on ${uni.shortName} (QS #${uni.qsRank})...`}
                  className="flex-1 rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper-2)] px-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-[var(--red)] focus:outline-none"
                />
                <button type="submit" className="btn-hard btn-red !min-h-0 !px-3 !py-1.5 !text-xs">
                  <Send className="h-3.5 w-3.5" />
                  <span>{zh ? "送出吐槽" : "Roast"}</span>
                </button>
              </form>

              <div className="space-y-2">
                {allComments.map((c) => (
                  <div key={c.id} className="rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper-2)] px-3 py-2 text-xs">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-soft)]">
                      <span className="font-bold text-[var(--red-deep)]">{c.author}</span>
                      {c.flair && (
                        <span className="rounded bg-[var(--sand-soft)] px-1.5 py-0.5 text-[10px] text-[var(--ink)]">
                          {c.flair}
                        </span>
                      )}
                      <span>•</span>
                      <span>{c.upvotes} cosigns</span>
                    </div>
                    <p className="text-[var(--ink)]">{c.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
