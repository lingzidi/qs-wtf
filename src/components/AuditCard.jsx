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
} from "lucide-react";

function StatPill({ label, value, barColor }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/40 p-2">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-zinc-400">{label}</span>
        <span className="font-mono font-black text-white">{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export default function AuditCard({
  uni,
  mode,
  userReaction,
  onReact,
  userComments,
  onAddComment,
}) {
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

  // Satirical stamp text
  let stampText = "FAIR RANK";
  let stampStyle = "border-zinc-500/50 bg-zinc-800/60 text-zinc-300";
  if (delta <= -15) {
    stampText = `🚨 FRAUD ALERT (${delta})`;
    stampStyle = "border-rose-500/60 bg-rose-500/15 text-rose-400 -rotate-1";
  } else if (delta < 0) {
    stampText = `📉 INFLATED (${delta})`;
    stampStyle = "border-amber-500/50 bg-amber-500/15 text-amber-300";
  } else if (delta >= 20) {
    stampText = `🐐 ROBBED (+${delta})`;
    stampStyle = "border-emerald-400/60 bg-emerald-500/15 text-emerald-300 rotate-1";
  } else if (delta > 0) {
    stampText = `📈 UNDERRATED (+${delta})`;
    stampStyle = "border-sky-400/50 bg-sky-500/15 text-sky-300";
  }

  // Clown / Fraud level
  const clownPct =
    delta < 0
      ? Math.min(99, Math.abs(delta) * 2 + 25)
      : delta > 20
      ? Math.min(99, delta + 15)
      : Math.max(5, 20 - Math.abs(delta));

  const accurateCount =
    uni.karma + (userReaction === "accurate" ? 1 : 0);
  const copiumCount =
    Math.max(12, Math.round(uni.karma * 0.18)) +
    (userReaction === "copium" ? 1 : 0);

  const handleShare = async () => {
    const rankLine = isReality
      ? `QS #${uni.qsRank} → Reality #${uni.realityRank} (${delta > 0 ? `+${delta}` : delta})`
      : `Delusion #${uni.delusionRank} (QS #${uni.qsRank} / Reality #${uni.realityRank})`;
    const text = `🚨 QS AUDIT: ${uni.name} | ${rankLine} — "${content.headline}" | https://qs.wtf`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
    } catch {
      // Fallback copy if clipboard permission was denied
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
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

  return (
    <article
      className={`relative overflow-hidden rounded-xl border-2 transition-all duration-200 ${
        isReality
          ? "border-zinc-800 bg-[#111115] hover:border-yellow-400 hover:shadow-[0_0_0_2px_rgba(250,204,21,0.45)]"
          : "border-purple-500/40 bg-gradient-to-br from-[#190E2E] via-[#130B22] to-[#1D1230] hover:border-amber-300 hover:shadow-[0_0_28px_rgba(245,158,11,0.35)]"
      }`}
    >
      {/* Top Dossier Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 ${
          isReality
            ? "border-zinc-800 bg-black/50"
            : "border-purple-500/30 bg-purple-950/40"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Primary Rank Box */}
          <div
            className={`flex items-baseline gap-1.5 rounded-md px-3 py-1 font-black ${
              isReality
                ? "bg-yellow-400 text-black"
                : "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black shadow"
            }`}
          >
            <span className="text-[10px] uppercase tracking-wider opacity-80">
              {isReality ? "REALITY" : "DELUSION"}
            </span>
            <span className="text-lg leading-none">
              #{isReality ? uni.realityRank : uni.delusionRank}
            </span>
          </div>

          {/* Comparison Pill */}
          <div className="flex items-center gap-1.5 rounded-md border border-white/10 bg-black/40 px-2.5 py-1 text-xs font-bold text-zinc-300">
            {isReality ? (
              <>
                <span className="text-zinc-400 line-through">QS #{uni.qsRank}</span>
                <span>→</span>
                <span className="text-white">#{uni.realityRank}</span>
              </>
            ) : (
              <>
                <Award className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-amber-300">
                  QS Official: #{uni.qsRank} • Reality: #{uni.realityRank}
                </span>
              </>
            )}
          </div>

          {/* Country / Region */}
          <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-300">
            {uni.country}
          </span>
        </div>

        {/* Rubber Stamp */}
        <div className="flex items-center gap-2">
          {isReality ? (
            <span
              className={`inline-flex items-center gap-1 rounded border-2 px-2.5 py-0.5 text-xs font-black tracking-wide ${stampStyle}`}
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
          ) : (
            <span className="rounded border border-amber-400/50 bg-amber-400/10 px-2.5 py-0.5 text-xs font-black text-amber-300">
              ⭐⭐⭐⭐⭐ QS COPIUM™
            </span>
          )}
        </div>
      </div>

      {/* Main Dossier Body */}
      <div className="p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-black tracking-tight text-white sm:text-xl">
              {uni.name}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isReality
                  ? "bg-zinc-800 text-yellow-300"
                  : "border border-amber-400/40 bg-purple-900/60 text-amber-200"
              }`}
            >
              {content.flair}
            </span>
          </div>

          {/* Clown / Snub Meter */}
          <div className="text-[11px] font-mono font-bold text-zinc-400">
            {delta < 0
              ? `🤡 QS Cap Level: ${clownPct}%`
              : delta > 20
              ? `🚨 Snub Severity: ${clownPct}%`
              : `⚖️ Accuracy: ${100 - clownPct}%`}
          </div>
        </div>

        {/* Punchy Headline */}
        <p
          className={`mb-2 text-sm font-extrabold sm:text-base ${
            isReality ? "text-yellow-300" : "text-amber-300"
          }`}
        >
          &ldquo;{content.headline}&rdquo;
        </p>

        {/* 1-Line Compact Honors / Pedigree Punchline */}
        {uni.honors?.summary && (
          <div className="mb-2.5 flex items-center gap-2 truncate rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-semibold text-zinc-200">
            <span className="truncate">{uni.honors.summary}</span>
          </div>
        )}

        {/* Verdict / Brochure Box */}
        <div
          className={`mb-3.5 rounded-lg border-l-4 p-3 text-sm leading-relaxed ${
            isReality
              ? "border-rose-500 bg-black/40 text-zinc-200"
              : "border-amber-400 bg-purple-950/40 text-purple-100"
          }`}
        >
          <span className="mr-1.5 text-[11px] font-black uppercase tracking-wider text-zinc-400">
            {isReality ? "AUDIT VERDICT:" : "BROCHURE CLAIM:"}
          </span>
          {isReality ? content.roast : content.pitch}
        </div>

        {/* 4-Metric Diagnostic Grid */}
        <div className="mb-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {isReality ? (
            <>
              <StatPill label="Tuition ROI" value={content.metrics.roi} barColor="bg-emerald-400" />
              <StatPill label="Research Rigor" value={content.metrics.researchRigor} barColor="bg-sky-400" />
              <StatPill label="Job Market" value={content.metrics.jobMarket} barColor="bg-yellow-400" />
              <StatPill label="Sanity / Weather" value={content.metrics.mentalHealth} barColor="bg-rose-400" />
            </>
          ) : (
            <>
              <StatPill label="HR Vibes" value={content.metrics.academicRep} barColor="bg-purple-400" />
              <StatPill label="Survey Clout" value={content.metrics.employerRep} barColor="bg-fuchsia-400" />
              <StatPill label="Intl Cash Cows" value={content.metrics.intlRatio} barColor="bg-amber-400" />
              <StatPill label="ESG PDFs" value={content.metrics.sustainability} barColor="bg-teal-400" />
            </>
          )}
        </div>

        {/* Satirical Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() =>
                onReact(uni.id, userReaction === "accurate" ? null : "accurate")
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-bold transition ${
                userReaction === "accurate"
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              <span>💀 Dead Accurate</span>
              <span className="font-mono text-[11px] opacity-80">
                {accurateCount.toLocaleString()}
              </span>
            </button>

            <button
              onClick={() =>
                onReact(uni.id, userReaction === "copium" ? null : "copium")
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-bold transition ${
                userReaction === "copium"
                  ? "border-purple-400 bg-purple-500/20 text-purple-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              <span>🤡 Pure Copium</span>
              <span className="font-mono text-[11px] opacity-80">
                {copiumCount.toLocaleString()}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-bold">
            <button
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-zinc-200 transition hover:border-yellow-400 hover:text-yellow-300"
            >
              <MessageSquareWarning className="h-3.5 w-3.5" />
              <span>Receipts ({allComments.length})</span>
            </button>

            <button
              onClick={() => setPeekOtherMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 transition ${
                peekOtherMode
                  ? "border-amber-400 bg-amber-400/15 text-amber-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>
                {peekOtherMode
                  ? "Reset"
                  : isReality
                  ? "See Delusion"
                  : "See Reality"}
              </span>
            </button>

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-zinc-300 transition hover:border-zinc-500 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Student / Alumni Receipts Drawer */}
        {expanded && (
          <div className="mt-3 space-y-3 rounded-lg border border-zinc-800 bg-black/50 p-3">
            {uni.honors && (
              <div className="rounded-lg border border-yellow-400/25 bg-zinc-900/80 p-3 text-xs">
                <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-yellow-400">
                  🏛️ Historical Pedigree &amp; Hard Receipts
                </div>
                <div className="space-y-1.5 text-zinc-200">
                  <div>
                    <span className="font-bold text-zinc-400">Awards &amp; Medals: </span>
                    <span>{uni.honors.awards}</span>
                  </div>
                  <div>
                    <span className="font-bold text-zinc-400">Notable Alumni / Impact: </span>
                    <span>{uni.honors.alumni}</span>
                  </div>
                  <div>
                    <span className="font-bold text-zinc-400">Other Rankings: </span>
                    <span className="font-semibold text-emerald-300">{uni.honors.benchmark}</span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-zinc-400">
                Anonymous Campus Receipts &amp; Roasts
              </div>
            <form onSubmit={handleCommentSubmit} className="mb-3 flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={`Drop a roast on ${uni.shortName} (QS #${uni.qsRank})...`}
                className="flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-yellow-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-md bg-yellow-400 px-3 py-1.5 text-xs font-black text-black transition hover:bg-yellow-300"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Roast</span>
              </button>
            </form>

            <div className="space-y-2">
              {allComments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-md border border-zinc-800/80 bg-zinc-900/60 px-3 py-2 text-xs"
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                    <span className="font-bold text-yellow-300">{c.author}</span>
                    {c.flair && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                        {c.flair}
                      </span>
                    )}
                    <span>•</span>
                    <span>{c.upvotes} cosigns</span>
                  </div>
                  <p className="text-zinc-200">{c.body}</p>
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
