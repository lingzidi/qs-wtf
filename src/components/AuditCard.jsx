import { memo, useState } from "react";
import {
  MessageSquareWarning,
  Share2,
  Eye,
  Check,
  TrendingUp,
  TrendingDown,
  Minus,
  Scale,
  Sliders,
  FileCheck2,
} from "lucide-react";
import { highlightParts } from "../lib/search";
import { universityPath, isPlainClick } from "../lib/links";
import { COPY } from "../lib/i18n";
import { RIG_KEYS, getSchoolSensitivity } from "../lib/rig";

function StatPill({ label, value, barColor }) {
  return (
    <div className="min-w-0 rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper)] p-2">
      <div className="mb-1 flex items-start justify-between gap-1 text-[11px]">
        <span className="min-w-0 break-words font-medium text-[var(--ink-soft)]">{label}</span>
        <span className="font-mono font-black text-[var(--ink)]">{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--line-soft)]">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

// Editorial flair in the data files is prefixed with a pictographic
// emoji per school (191 reality + 214 delusion). The data stays as
// written (search still matches it); the card displays the label in
// plain type so the page is not emoji wallpaper.
const plainLabel = (s) =>
  (s || "")
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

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

// Folder-tab exhibit card. The delta — the whole joke — is the biggest
// number on the card, with a bar scaled to the largest |delta| in the
// dataset. QS rank is struck through in red pen; the Reality rank is
// stamped in. Memoised: slider drags and mode wipes don't re-render
// 191 cards (props are primitives + a stable callback).
function AuditCard({
  uni,
  mode,
  lang = "en",
  compareSelected,
  onToggleCompare,
  onOpenUniversity,
  communityRank = null,
  matchReason,
  matchField,
  query,
  index = 0,
  maxAbsDelta = 134,
}) {
  const t = COPY[lang] || COPY.en;
  const zh = lang === "zh";
  const [expanded, setExpanded] = useState(false);
  const [peekOtherMode, setPeekOtherMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const sensitivity = getSchoolSensitivity(uni.id);

  const activeMode = peekOtherMode ? (mode === "reality" ? "delusion" : "reality") : mode;
  const isReality = activeMode === "reality";
  const content = isReality ? uni.reality : uni.delusion;
  const delta = uni.qsRank - uni.realityRank; // + = robbed, − = inflated
  // Pre-written editorial roasts only — no voting or user commenting
  // exists on this site (removed Dec 2026; both were localStorage-only).
  const allComments = uni.comments || [];

  let stampText = zh ? "排名公道" : "FAIR RANK";
  if (delta <= -15) stampText = zh ? `灌水警報 (${delta})` : `FRAUD ALERT (${delta})`;
  else if (delta < 0) stampText = zh ? `膨脹 (${delta})` : `INFLATED (${delta})`;
  else if (delta >= 20) stampText = zh ? `嚴重低估 (+${delta})` : `ROBBED (+${delta})`;
  else if (delta > 0) stampText = zh ? `被低估 (+${delta})` : `UNDERRATED (+${delta})`;

  const handleShare = async () => {
    const rankLine = isReality
      ? `QS #${uni.qsRank} → Reality #${uni.realityRank} (${delta > 0 ? `+${delta}` : delta})`
      : `Delusion #${uni.delusionRank} (QS #${uni.qsRank} / Reality #${uni.realityRank})`;
    const url = `https://qs.wtf/#uni=${uni.id}`;
    const text = `QS AUDIT: ${uni.name} | ${rankLine} — "${content.headline}"`;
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
      if (err?.name === "AbortError") return;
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

  const receiptsId = `receipts-${uni.id}`;
  const barPct = Math.max(3, Math.round((Math.abs(delta) / maxAbsDelta) * 100));

  return (
    <div className={query ? "reveal in" : "reveal"} style={{ "--d": `${Math.min(index, 7) * 45}ms` }}>
      <span className="folder-tab" aria-hidden="true">
        {t.fileNo} {uni.id.toUpperCase()} · {uni.country} · {t.exhibit} #{uni.realityRank}
      </span>
      <article
        id={`uni-${uni.id}`}
        data-cursor="card"
        className="audit-card paper-card-sm scroll-mt-[196px] lg:scroll-mt-36 overflow-hidden transition-shadow hover:shadow-[8px_8px_0_var(--line)]"
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[205px_minmax(0,1fr)_185px]">
          {/* Delta — the biggest number on the card */}
          <div className="order-1 flex min-w-0 flex-col border-b-2 border-dashed border-[var(--line-soft)] p-3 sm:p-4 lg:border-b-0 lg:border-r-2">
            <p className="hud">
              {delta < 0 ? t.deltaFraud : delta > 0 ? t.deltaRobbed : t.deltaExact}
            </p>
            <p
              className={`delta-mega mt-1 ${
                delta < 0 ? "text-[var(--red)]" : delta > 0 ? "text-[var(--green)]" : ""
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </p>
            <div className="delta-bar-track mt-3" aria-hidden="true">
              <div
                className="delta-bar"
                style={{
                  width: `${barPct}%`,
                  background: delta < 0 ? "var(--red)" : "var(--green)",
                }}
              />
            </div>
            <span
              className={`mt-3 inline-flex max-w-full flex-wrap items-center gap-1 break-words rounded border-[3px] border-[var(--red)] px-2 py-0.5 text-[11px] font-black tracking-wide text-[var(--red)] ${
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
            {matchReason && (
              <span className="mt-2 block w-fit rounded-full border-2 border-[var(--red)] bg-[var(--sand-soft)] px-2 py-0.5 text-[11px] font-black">
                {matchReason}
              </span>
            )}
            <span className="mt-auto block break-words pt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
              {uni.country} · {uni.region}
            </span>
          </div>

          {/* Rank stamp block */}
          <div className="order-2 flex min-w-0 flex-col items-end justify-between gap-1 border-b-2 border-dashed border-[var(--line-soft)] p-3 text-right sm:p-4 lg:order-3 lg:border-b-0 lg:border-l-2">
            {isReality ? (
              <>
                <span className="font-mono text-sm font-bold text-[var(--ink-soft)]">
                  <span className={delta === 0 ? "" : "qs-struck"}>QS #{uni.qsRank}</span>
                  <span className="ml-1 text-[10px] uppercase tracking-wider">2025</span>
                </span>
                <span aria-hidden="true" className="text-lg font-black text-[var(--red)]">
                  ↓
                </span>
                <span
                  key={activeMode}
                  className="stamp-in inline-block border-[3.5px] border-[var(--red)] px-3 py-1 font-display text-3xl leading-none text-[var(--red)]"
                >
                  #{uni.realityRank}
                </span>
                <span className="hud">REALITY</span>
                {communityRank && (
                  <span className="rounded border-2 border-[var(--line)] bg-[var(--paper)] px-2 py-0.5 font-mono text-[11px] font-black text-[var(--ink)]">
                    {zh ? `社群 #${communityRank}` : `Community #${communityRank}`}
                  </span>
                )}
                {sensitivity && (
                  <span
                    className="font-mono text-[10px] font-bold text-[var(--ink-soft)]"
                    title={zh ? "不同權重配方下的排名波幅" : "Rank range across weighting regimes"}
                  >
                    {zh ? "波幅" : "Range"} #{sensitivity.minRank}–#{sensitivity.maxRank}
                  </span>
                )}
                <span className="font-mono text-[11px] font-black text-[var(--ink-soft)]">
                  QS #{uni.qsRank} → #{uni.realityRank}
                </span>
              </>
            ) : (
              <>
                <span className="font-mono text-xs font-bold text-[var(--ink-soft)]">
                  QS #{uni.qsRank} · Reality #{uni.realityRank}
                </span>
                <span
                  key={activeMode}
                  className="stamp-in inline-block border-[3.5px] border-[var(--ink)] px-3 py-1 font-display text-3xl leading-none text-[var(--ink)]"
                >
                  #{uni.delusionRank}
                </span>
                <span className="hud">DELUSION</span>
                <span className="font-mono text-[11px] font-black text-[var(--ink-soft)]">
                  QS #{uni.qsRank} → #{uni.realityRank}
                </span>
              </>
            )}
          </div>

          {/* Body */}
          <div className="order-3 col-span-2 min-w-0 p-3 sm:p-4 lg:order-2 lg:col-span-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display min-w-0 break-words text-xl tracking-tight sm:text-2xl">
                {/* Real link to the prerendered university page so crawlers
                    (and modifier/middle clicks) can follow it; a plain
                    click is intercepted and does exactly what clicking
                    the name did before — nothing. Style inherits. */}
                <a
                  href={universityPath(uni)}
                  onClick={(e) => {
                    if (isPlainClick(e) && onOpenUniversity) {
                      e.preventDefault();
                      onOpenUniversity(uni);
                    }
                  }}
                  className="text-inherit no-underline hover:text-[var(--red-deep)] hover:underline"
                >
                  <Highlighted
                    text={uni.name}
                    query={query}
                    active={matchField === "name" || matchField === "shortName"}
                  />
                </a>
              </h3>
              <span className="max-w-full break-words rounded-full border-2 border-[var(--line-soft)] bg-[var(--sand-soft)] px-2.5 py-0.5 text-[11px] font-bold">
                {plainLabel(content.flair)}
              </span>
            </div>

            <p className="mt-1.5 text-[15px] font-extrabold text-[var(--red-deep)] sm:text-base">
              &ldquo;
              <Highlighted
                text={content.headline}
                query={query}
                active={Boolean(matchField?.endsWith("headline"))}
              />
              &rdquo;
            </p>

            <div className="mt-3 rounded-lg border-l-4 border-[var(--red)] bg-[var(--sand-soft)] p-3 text-sm leading-relaxed">
              <span className="mr-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--ink-soft)]">
                {isReality ? (zh ? "稽核毒舌：" : "AUDIT VERDICT:") : zh ? "招生簡章吹牛：" : "BROCHURE CLAIM:"}
              </span>
              <Highlighted
                text={isReality ? content.roast : content.pitch}
                query={query}
                active={matchField === "reality.roast"}
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 [&>*]:min-w-0">
              {isReality ? (
                <>
                  <StatPill label={zh ? "學費性價比" : "Tuition ROI"} value={content.metrics.roi} barColor="bg-[var(--ink)]" />
                  <StatPill label={zh ? "研究硬實力" : "Research Rigor"} value={content.metrics.researchRigor} barColor="bg-[var(--ink)]" />
                  <StatPill label={zh ? "就業市場" : "Job Market"} value={content.metrics.jobMarket} barColor="bg-[var(--ink)]" />
                  <StatPill label={zh ? "身心／天氣" : "Sanity / Weather"} value={content.metrics.mentalHealth} barColor="bg-[var(--ink)]" />
                </>
              ) : (
                <>
                  <StatPill label={zh ? "HR 體感" : "HR Vibes"} value={content.metrics.academicRep} barColor="bg-[var(--red)]" />
                  <StatPill label={zh ? "問卷灌水" : "Survey Clout"} value={content.metrics.employerRep} barColor="bg-[var(--red)]" />
                  <StatPill label={zh ? "國際學費大戶" : "Intl Cash Cows"} value={content.metrics.intlRatio} barColor="bg-[var(--red)]" />
                  <StatPill label={zh ? "ESG 報告" : "ESG PDFs"} value={content.metrics.sustainability} barColor="bg-[var(--red)]" />
                </>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t-2 border-[var(--line-soft)] pt-3 text-xs">
              <a
                href={universityPath(uni)}
                onClick={(e) => {
                  if (isPlainClick(e) && onOpenUniversity) {
                    e.preventDefault();
                    onOpenUniversity(uni);
                  }
                }}
                className="btn-hard btn-red !min-h-0 !px-3 !py-1 !text-xs"
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>{zh ? "專頁 · 證據 · 留言" : "Dossier · Evidence · Comments"}</span>
              </a>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                aria-controls={receiptsId}
                className="btn-hard !min-h-0 !px-3 !py-1 !text-xs"
              >
                <MessageSquareWarning className="h-3.5 w-3.5" />
                <span>{zh ? `實證 & 敏感度 (${allComments.length})` : `Receipts & Sensitivity (${allComments.length})`}</span>
              </button>
              <button
                type="button"
                onClick={() => setPeekOtherMode((v) => !v)}
                aria-pressed={peekOtherMode}
                className="btn-hard !min-h-0 !px-3 !py-1 !text-xs"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>
                  {peekOtherMode
                    ? zh
                      ? "恢復"
                      : "Reset"
                    : isReality
                      ? zh
                        ? "看幻覺版"
                        : "See Delusion"
                      : zh
                        ? "看現實版"
                        : "See Reality"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(uni)}
                aria-pressed={compareSelected}
                className={`btn-hard !min-h-0 !px-3 !py-1 !text-xs ${compareSelected ? "!bg-[var(--ink)] !text-[var(--paper)]" : ""}`}
              >
                <Scale className="h-3.5 w-3.5" />
                <span>{compareSelected ? (zh ? "已選比對 ✓" : "In compare ✓") : zh ? "比對" : "Compare"}</span>
              </button>
              <button type="button" onClick={handleShare} className="btn-hard !min-h-0 !px-3 !py-1 !text-xs">
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--green)]" />
                    <span className="text-[var(--green)]">{zh ? "已複製" : "Copied"}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{zh ? "分享" : "Share"}</span>
                  </>
                )}
              </button>
            </div>

            {expanded && (
              <div
                id={receiptsId}
                role="region"
                aria-label={`Receipts for ${uni.name}`}
                className="mt-3 space-y-3 rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-3"
              >
                {sensitivity && (
                  <div className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper-2)] p-3 text-xs">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--red-deep)]">
                        <Sliders className="h-3.5 w-3.5" />
                        {zh ? "權重敏感度（點變點郁）" : "Weight Sensitivity"}
                      </span>
                      <span className="font-mono text-[11px] font-black">
                        #{sensitivity.minRank} – #{sensitivity.maxRank}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {RIG_KEYS.map((k) => {
                        const imp = sensitivity.impacts[k];
                        return (
                          <div
                            key={k}
                            className="rounded border border-[var(--line-soft)] bg-[var(--paper)] px-2 py-1"
                          >
                            <div className="truncate text-[10px] text-[var(--ink-soft)]">
                              {t.simSliders[k]}
                            </div>
                            <div
                              className={`font-mono text-[11px] font-black ${
                                imp > 0
                                  ? "text-[var(--green)]"
                                  : imp < 0
                                    ? "text-[var(--red)]"
                                    : "text-[var(--ink-soft)]"
                              }`}
                            >
                              {imp > 0 ? `+${imp}` : imp} {zh ? "位" : "ranks"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {uni.honors && (
                  <div className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper-2)] p-3 text-xs">
                    <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-[var(--red-deep)]">
                      {zh ? "§ 歷史底蘊與硬核實證" : "§ Historical Pedigree & Hard Receipts"}
                    </div>
                    <div className="space-y-1.5">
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
                        <span className="font-semibold text-[var(--green)]">
                          {uni.honors.benchmark}
                        </span>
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
                    {t.editorialRoasts}
                  </div>
                  <div className="space-y-2">
                    {allComments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper-2)] px-3 py-2 text-xs"
                      >
                        <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-soft)]">
                          <span className="font-bold text-[var(--red-deep)]">{c.author}</span>
                          {c.flair && (
                            <span className="rounded bg-[var(--sand-soft)] px-1.5 py-0.5 text-[10px] text-[var(--ink)]">
                              {plainLabel(c.flair)}
                            </span>
                          )}
                        </div>
                        <p>{c.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

export default memo(AuditCard);
