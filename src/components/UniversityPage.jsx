import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Sliders,
  FileCheck2,
  MessageSquare,
  ExternalLink,
  Send,
  Swords,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { COPY } from "../lib/i18n";
import { RIG_KEYS, getSchoolSensitivity } from "../lib/rig";
import {
  getUniversityCommunity,
  submitUniversityComment,
  submitUniversityEvidence,
} from "../lib/api";
import CaptchaField from "./CaptchaField";

const METRIC_OPTIONS = {
  en: {
    jobMarket: "Employment Rate / Job Market",
    roi: "Graduate Salary / Tuition ROI",
    researchRigor: "Research Rigor / Rankings",
    mentalHealth: "Student Experience / Sanity",
    general: "General / Other Correction",
  },
  zh: {
    jobMarket: "就業率／就業市場",
    roi: "畢業薪金／學費性價比 (ROI)",
    researchRigor: "研究硬實力／他榜數據",
    mentalHealth: "學習體驗／身心壓力",
    general: "其他資料更正",
  },
};

export default function UniversityPage({
  uni,
  universities,
  lang = "en",
  communityRank = null,
  communityVoteCount = 0,
  onNavigate,
  onOpenUniversity,
}) {
  const zh = lang === "zh";
  const t = COPY[lang] || COPY.en;
  const sensitivity = useMemo(() => getSchoolSensitivity(uni.id), [uni.id]);

  const [community, setCommunity] = useState({ comments: [], evidence: [], duel: null });
  const [loading, setLoading] = useState(true);

  // Evidence form state
  const [evOpen, setEvOpen] = useState(false);
  const [evMetric, setEvMetric] = useState("jobMarket");
  const [evClaim, setEvClaim] = useState("");
  const [evUrl, setEvUrl] = useState("");
  const [evName, setEvName] = useState("");
  const [evCaptcha, setEvCaptcha] = useState({ ready: false });
  const [evCaptchaReset, setEvCaptchaReset] = useState(0);
  const [evBusy, setEvBusy] = useState(false);
  const [evMsg, setEvMsg] = useState(null);

  // Comment form state
  const [cmName, setCmName] = useState("");
  const [cmBody, setCmBody] = useState("");
  const [cmUrl, setCmUrl] = useState("");
  const [cmCaptcha, setCmCaptcha] = useState({ ready: false });
  const [cmCaptchaReset, setCmCaptchaReset] = useState(0);
  const [cmBusy, setCmBusy] = useState(false);
  const [cmMsg, setCmMsg] = useState(null);

  const loadCommunity = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getUniversityCommunity(uni.id);
      setCommunity({
        comments: data.comments || [],
        evidence: data.evidence || [],
        duel: data.duel || null,
      });
    } catch {
      setCommunity({ comments: [], evidence: [], duel: null });
    } finally {
      setLoading(false);
    }
  }, [uni.id]);

  useEffect(() => {
    loadCommunity();
  }, [loadCommunity]);

  const neighbors = useMemo(() => {
    const sorted = [...universities].sort((a, b) => a.realityRank - b.realityRank);
    const idx = sorted.findIndex((u) => u.id === uni.id);
    return { prev: sorted[idx - 1] || null, next: sorted[idx + 1] || null };
  }, [universities, uni.id]);

  const handleEvidenceSubmit = async (e) => {
    e.preventDefault();
    if (evBusy) return;
    setEvBusy(true);
    setEvMsg(null);
    try {
      await submitUniversityEvidence(uni.id, {
        metricKey: evMetric,
        claim: evClaim,
        sourceUrl: evUrl,
        submitterName: evName,
        challengeToken: evCaptcha.challengeToken,
        challengeAnswer: evCaptcha.challengeAnswer,
        turnstileToken: evCaptcha.turnstileToken,
        website: evCaptcha.website,
      });
      setEvClaim("");
      setEvUrl("");
      setEvCaptchaReset((n) => n + 1);
      setEvMsg({
        ok: true,
        text: zh
          ? "已收到你嘅證據！已進入待審隊列，審核通過後會公開標明來源並檢討分數。"
          : "Evidence submitted! It is now in the moderation queue; once verified, the source will be published and scores reviewed.",
      });
    } catch (err) {
      setEvMsg({ ok: false, text: err.message });
      setEvCaptchaReset((n) => n + 1);
    } finally {
      setEvBusy(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (cmBusy) return;
    setCmBusy(true);
    setCmMsg(null);
    try {
      await submitUniversityComment(uni.id, {
        authorName: cmName,
        body: cmBody,
        sourceUrl: cmUrl,
        challengeToken: cmCaptcha.challengeToken,
        challengeAnswer: cmCaptcha.challengeAnswer,
        turnstileToken: cmCaptcha.turnstileToken,
        website: cmCaptcha.website,
      });
      setCmBody("");
      setCmUrl("");
      setCmCaptchaReset((n) => n + 1);
      setCmMsg({
        ok: true,
        text: zh
          ? "留言已提交！先審後出：通過審核後就會公開顯示喺呢頁。"
          : "Comment received! Pre-moderation is enabled: it will appear publicly once approved.",
      });
    } catch (err) {
      setCmMsg({ ok: false, text: err.message });
      setCmCaptchaReset((n) => n + 1);
    } finally {
      setCmBusy(false);
    }
  };

  const delta = uni.qsRank - uni.realityRank;
  const metricLabels = METRIC_OPTIONS[zh ? "zh" : "en"];

  return (
    <div className="mx-auto max-w-[1040px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="btn-hard !min-h-0 !px-3.5 !py-1.5 !text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {zh ? "返去完整榜單" : "Back to full ranking"}
        </button>
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">
          FILE {uni.id.toUpperCase()} · {uni.country} · {uni.region}
        </span>
      </div>

      {/* Header + 4-way Rank Strip */}
      <section className="paper-card p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="kicker">
              {delta < 0
                ? zh
                  ? `QS 灌水 (${delta})`
                  : `INFLATED (${delta})`
                : delta > 0
                  ? zh
                    ? `QS 低估 (+${delta})`
                    : `ROBBED (+${delta})`
                  : zh
                    ? "QS 罕見公道"
                    : "FAIR RANK"}
            </span>
            <h1 className="font-display mt-3 text-3xl leading-tight sm:text-4xl">{uni.name}</h1>
            <p className="mt-1 text-base font-extrabold text-[var(--red-deep)]">
              &ldquo;{uni.reality.headline}&rdquo;
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] p-3">
            <div className="hud">QS 2025</div>
            <div className="font-display mt-1 text-3xl">#{uni.qsRank}</div>
          </div>
          <div className="rounded-lg border-2 border-[var(--red)] bg-[var(--paper)] p-3">
            <div className="hud !text-[var(--red)]">{zh ? "編輯現實版" : "Editorial Reality"}</div>
            <div className="font-display mt-1 text-3xl text-[var(--red)]">#{uni.realityRank}</div>
          </div>
          <div className="rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] p-3">
            <div className="hud">
              {zh ? `社群版 (${communityVoteCount} 票)` : `Community (${communityVoteCount})`}
            </div>
            <div className="font-display mt-1 text-3xl">
              {communityRank ? `#${communityRank}` : "—"}
            </div>
          </div>
          <div className="rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] p-3">
            <div className="hud flex items-center gap-1">
              <Swords className="h-3 w-3" />
              {zh ? "對決 Elo" : "Duel Elo"}
            </div>
            <div className="font-display mt-1 text-3xl">
              {community.duel ? community.duel.elo : "1500"}
            </div>
            {community.duel && (
              <div className="font-mono text-[10px] font-bold text-[var(--ink-soft)]">
                {community.duel.wins}W-{community.duel.losses}L
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 rounded-lg border-l-4 border-[var(--red)] bg-[var(--sand-soft)] p-4 text-sm leading-relaxed">
          <span className="mr-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--ink-soft)]">
            {zh ? "稽核毒舌：" : "AUDIT VERDICT:"}
          </span>
          {uni.reality.roast}
        </div>

        {/* Editorial 0-100 scores */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { k: "roi", label: zh ? "學費性價比" : "Tuition ROI", v: uni.reality.metrics.roi },
            { k: "researchRigor", label: zh ? "研究硬實力" : "Research Rigor", v: uni.reality.metrics.researchRigor },
            { k: "jobMarket", label: zh ? "就業市場" : "Job Market", v: uni.reality.metrics.jobMarket },
            { k: "mentalHealth", label: zh ? "身心／天氣" : "Sanity / Weather", v: uni.reality.metrics.mentalHealth },
          ].map((m) => (
            <div key={m.k} className="rounded-md border-2 border-[var(--line-soft)] bg-[var(--paper)] p-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ink-soft)]">{m.label}</span>
                <span className="font-mono font-black">{m.v}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--line-soft)]">
                <div className="h-full rounded-full bg-[var(--ink)]" style={{ width: `${m.v}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sensitivity Breakdown */}
      {sensitivity && (
        <section className="paper-card p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display flex items-center gap-2 text-2xl">
                <Sliders className="h-5 w-5 text-[var(--red)]" />
                {zh ? "權重敏感度分析（唔再係黑箱）" : "Weight Sensitivity (No Black Box)"}
              </h2>
              <p className="mt-1 text-xs font-medium text-[var(--ink-soft)]">
                {zh
                  ? "呢間學校喺唔同權重配方下排名點郁：波幅越大，代表佢越依賴特定指標（例如問卷或 ESG）。"
                  : "How this school's rank shifts across weighting regimes. Wider spread = more sensitive to methodology choices."}
              </p>
            </div>
            <span
              className={`rounded border-2 px-2.5 py-1 font-mono text-xs font-black ${
                sensitivity.level === "stable"
                  ? "border-[var(--green)] text-[var(--green)]"
                  : sensitivity.level === "volatile"
                    ? "border-[var(--red)] text-[var(--red)]"
                    : "border-[var(--line)] text-[var(--ink)]"
              }`}
            >
              {zh ? "排名波幅：" : "RANGE: "}#{sensitivity.minRank} – #{sensitivity.maxRank} (
              {sensitivity.level === "stable"
                ? zh
                  ? "穩陣"
                  : "Stable"
                : sensitivity.level === "volatile"
                  ? zh
                    ? "高度受權重影響"
                    : "High Sensitivity"
                  : zh
                    ? "中等波幅"
                    : "Moderate"}
              )
            </span>
          </div>

          {/* Visual range bar on 1..N scale */}
          <div className="mt-4">
            <div className="mb-1 flex justify-between font-mono text-[10px] font-bold text-[var(--ink-soft)]">
              <span>#1</span>
              <span>#{Math.round(universities.length / 2)}</span>
              <span>#{universities.length}</span>
            </div>
            <div className="relative h-4 w-full rounded-full border-2 border-[var(--line)] bg-[var(--paper)]">
              <div
                className="absolute top-0 h-full rounded-full bg-[var(--red)]/30"
                style={{
                  left: `${((sensitivity.minRank - 1) / Math.max(1, universities.length - 1)) * 100}%`,
                  width: `${Math.max(3, ((sensitivity.maxRank - sensitivity.minRank) / Math.max(1, universities.length - 1)) * 100)}%`,
                }}
              />
              <div
                title={`Reality #${uni.realityRank}`}
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--paper-2)] bg-[var(--red)]"
                style={{ left: `${((uni.realityRank - 1) / Math.max(1, universities.length - 1)) * 100}%` }}
              />
            </div>
          </div>

          {/* Preset comparison */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: "qs", label: t.simPresets.qs.label, r: sensitivity.presetRanks.qs },
              { id: "go8", label: t.simPresets.go8.label, r: sensitivity.presetRanks.go8 },
              { id: "reality", label: t.simPresets.reality.label, r: sensitivity.presetRanks.reality },
              { id: "chaos", label: t.simPresets.chaos.label, r: sensitivity.presetRanks.chaos },
            ].map((p) => (
              <div key={p.id} className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-2.5 text-xs">
                <div className="font-bold text-[var(--ink-soft)]">{p.label}</div>
                <div className="font-display mt-1 text-xl">#{p.r}</div>
              </div>
            ))}
          </div>

          {/* Per-factor sensitivity */}
          <div className="mt-4">
            <p className="text-xs font-black uppercase tracking-wider text-[var(--ink-soft)]">
              {zh ? "單項權重提高時排名變動（相對均衡權重）" : "Rank shift when boosting each factor (vs balanced weights)"}
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {RIG_KEYS.map((k) => {
                const imp = sensitivity.impacts[k];
                return (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] px-3 py-2 text-xs"
                  >
                    <span className="font-bold">{t.simSliders[k]}</span>
                    <span
                      className={`font-mono font-black ${
                        imp > 0 ? "text-[var(--green)]" : imp < 0 ? "text-[var(--red)]" : "text-[var(--ink-soft)]"
                      }`}
                    >
                      {imp > 0 ? `▲ +${imp}` : imp < 0 ? `▼ ${imp}` : "±0"}{" "}
                      {zh ? "位" : "ranks"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Evidence Submission & Verified Receipts */}
      <section id="evidence" className="paper-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-2xl">
              <FileCheck2 className="h-5 w-5 text-[var(--green)]" />
              {zh ? "可查證據 & 提交證據" : "Verifiable Evidence & Submissions"}
            </h2>
            <p className="mt-1 text-xs font-medium text-[var(--ink-soft)]">
              {zh
                ? "覺得呢間學校就業率、畢業薪金或研究分唔準？貼上官方統計或公開來源連結，審核後會標明來源並檢討分數。"
                : "Think our ROI, salary, or job market score is off? Submit an official source link — once reviewed, we publish the source and update scores."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEvOpen((v) => !v);
              setEvMsg(null);
            }}
            className="btn-hard btn-red !min-h-0 !px-3.5 !py-1.5 !text-xs"
          >
            <Send className="h-3.5 w-3.5" />
            {evOpen
              ? zh
                ? "收起表格"
                : "Hide form"
              : zh
                ? "提交證據"
                : "Submit evidence"}
          </button>
        </div>

        {evOpen && (
          <form
            onSubmit={handleEvidenceSubmit}
            className="mt-4 space-y-3 rounded-xl border-2 border-[var(--line)] bg-[var(--paper)] p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold">
                {zh ? "對應指標" : "Metric category"}
                <select
                  value={evMetric}
                  onChange={(e) => setEvMetric(e.target.value)}
                  className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-sm text-[var(--ink)]"
                >
                  {Object.entries(metricLabels).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-bold">
                {zh ? "稱呼（可留空）" : "Your name (optional)"}
                <input
                  type="text"
                  maxLength={40}
                  value={evName}
                  onChange={(e) => setEvName(e.target.value)}
                  placeholder={zh ? "例如：校友 / 匿名" : "e.g. Alum / Anonymous"}
                  className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>
            </div>
            <label className="block text-xs font-bold">
              {zh ? "來源連結（必填，須為 https:// 或 http://）" : "Source URL (required, https:// or http://)"}
              <input
                type="url"
                required
                value={evUrl}
                onChange={(e) => setEvUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs font-bold">
              {zh ? "證據重點（就業率、中位數薪金、學費數據等）" : "Evidence summary (employment rate, median salary, tuition data…)"}
              <textarea
                required
                minLength={10}
                maxLength={600}
                rows={3}
                value={evClaim}
                onChange={(e) => setEvClaim(e.target.value)}
                placeholder={
                  zh
                    ? "請簡述數據年份、數字同埋你覺得邊項分數應該點調整…"
                    : "State the year, figure, and which score should be adjusted…"
                }
                className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </label>
            <CaptchaField lang={lang} onChange={setEvCaptcha} resetKey={evCaptchaReset} />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={evBusy || !evCaptcha.ready}
                className="btn-hard btn-red !min-h-0 !px-4 !py-2 !text-xs"
              >
                {evBusy ? (zh ? "提交中…" : "Submitting…") : zh ? "送入待審隊列" : "Submit for review"}
              </button>
              <span className="text-[11px] text-[var(--ink-soft)]">
                {zh ? "先審後出，只收有公開來源嘅資料。" : "Pre-moderated; verifiable public links only."}
              </span>
            </div>
          </form>
        )}

        {evMsg && (
          <p
            className={`mt-3 flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-bold ${
              evMsg.ok
                ? "border-[var(--green)] bg-[var(--paper)] text-[var(--green)]"
                : "border-[var(--red)] bg-[var(--paper)] text-[var(--red)]"
            }`}
          >
            {evMsg.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
            {evMsg.text}
          </p>
        )}

        {/* Approved evidence list */}
        <div className="mt-4 space-y-2.5">
          {loading ? (
            <p className="text-xs text-[var(--ink-soft)]">{zh ? "載入已審核證據…" : "Loading verified evidence…"}</p>
          ) : community.evidence.length === 0 ? (
            <p className="rounded-lg border-2 border-dashed border-[var(--line-soft)] p-4 text-xs text-[var(--ink-soft)]">
              {zh
                ? "暫時未有社群提交並通過審核嘅補充證據。如果你有官方就業報告或薪金數據，歡迎撳右上角「提交證據」。"
                : "No verified community evidence yet for this school. Have an official graduate outcomes report or salary source? Hit Submit evidence above."}
            </p>
          ) : (
            community.evidence.map((ev) => (
              <div
                key={ev.id}
                className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded bg-[var(--sand-soft)] px-2 py-0.5 font-black text-[var(--ink)]">
                    {metricLabels[ev.metric_key] || ev.metric_key}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-soft)]">
                    {ev.submitter_name ? `${ev.submitter_name} · ` : ""}
                    {String(ev.reviewed_at || ev.created_at).slice(0, 10)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--ink)]">{ev.claim}</p>
                {ev.admin_note && (
                  <p className="mt-1 font-semibold text-[var(--green)]">
                    {zh ? "編輯審核備註：" : "Editor note: "}
                    {ev.admin_note}
                  </p>
                )}
                <a
                  href={ev.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 break-all font-bold text-[var(--red-deep)] underline underline-offset-2"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  {ev.source_url}
                </a>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Moderated Comments Section */}
      <section id="comments" className="paper-card p-5 sm:p-7">
        <h2 className="font-display flex items-center gap-2 text-2xl">
          <MessageSquare className="h-5 w-5 text-[var(--red)]" />
          {zh
            ? `公開討論與留言 (${community.comments.length})`
            : `Community Discussion (${community.comments.length})`}
        </h2>
        <p className="mt-1 text-xs font-medium text-[var(--ink-soft)]">
          {zh
            ? "唔使註冊，填名就得。所有留言先審後出——鼓勵附來源連結講清邊度排得唔啱，純鬧街／打手刷好評唔會批。"
            : "No account required — just pick a display name. All comments are pre-moderated: bring facts or source links; spam, astroturfing, and pure flamebait won't be approved."}
        </p>

        {/* Comment List */}
        <div className="mt-4 space-y-2.5">
          {loading ? (
            <p className="text-xs text-[var(--ink-soft)]">{zh ? "載入留言…" : "Loading comments…"}</p>
          ) : community.comments.length === 0 ? (
            <p className="rounded-lg border-2 border-dashed border-[var(--line-soft)] p-4 text-xs text-[var(--ink-soft)]">
              {zh ? "未有公開留言，做第一個講真話嘅人！" : "No approved comments yet — be the first to weigh in."}
            </p>
          ) : (
            community.comments.map((c) => (
              <article
                key={c.id}
                className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-[var(--red-deep)]">{c.author_name}</span>
                  <span className="font-mono text-[10px] text-[var(--ink-soft)]">
                    {String(c.created_at).slice(0, 16).replace("T", " ")}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-[var(--ink)]">{c.body}</p>
                {c.source_url && (
                  <a
                    href={c.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 break-all text-xs font-bold text-[var(--green)] underline underline-offset-2"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    {zh ? "附帶來源：" : "Source: "}
                    {c.source_url}
                  </a>
                )}
              </article>
            ))
          )}
        </div>

        {/* New Comment Form */}
        <form
          onSubmit={handleCommentSubmit}
          className="mt-5 space-y-3 rounded-xl border-2 border-[var(--line)] bg-[var(--paper)] p-4"
        >
          <div className="text-xs font-black uppercase tracking-wider text-[var(--ink)]">
            {zh ? "發表留言（先審後出）" : "Leave a comment (pre-moderated)"}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold">
              {zh ? "稱呼（必填，唔使註冊）" : "Display name (required, no login)"}
              <input
                type="text"
                required
                maxLength={40}
                value={cmName}
                onChange={(e) => setCmName(e.target.value)}
                placeholder={zh ? "例如：CS 畢業生" : "e.g. CS Grad 2024"}
                className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </label>
            <label className="block text-xs font-bold">
              {zh ? "來源連結（強烈鼓勵，可留空）" : "Source URL (encouraged, optional)"}
              <input
                type="url"
                value={cmUrl}
                onChange={(e) => setCmUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </label>
          </div>
          <label className="block text-xs font-bold">
            {zh ? "留言內容" : "Comment"}
            <textarea
              required
              minLength={8}
              maxLength={1200}
              rows={3}
              value={cmBody}
              onChange={(e) => setCmBody(e.target.value)}
              placeholder={
                zh
                  ? "講講邊項指標唔公道、實際讀書／就業體驗點樣…"
                  : "Tell us what's unfair or accurate about this school's rank…"
              }
              className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </label>
          <CaptchaField lang={lang} onChange={setCmCaptcha} resetKey={cmCaptchaReset} />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={cmBusy || !cmCaptcha.ready}
              className="btn-hard btn-red !min-h-0 !px-4 !py-2 !text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              {cmBusy ? (zh ? "提交中…" : "Posting…") : zh ? "提交留言" : "Submit comment"}
            </button>
            <span className="text-[11px] text-[var(--ink-soft)]">
              {zh ? "每小時限 5 條；純鬧街或廣告唔批。" : "Max 5/hour; spam & flamebait rejected."}
            </span>
          </div>
          {cmMsg && (
            <p
              className={`flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-bold ${
                cmMsg.ok
                  ? "border-[var(--green)] bg-[var(--paper-2)] text-[var(--green)]"
                  : "border-[var(--red)] bg-[var(--paper-2)] text-[var(--red)]"
              }`}
            >
              {cmMsg.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
              {cmMsg.text}
            </p>
          )}
        </form>
      </section>

      {/* Prev / Next navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
        {neighbors.prev ? (
          <button
            type="button"
            onClick={() => onOpenUniversity(neighbors.prev)}
            className="text-[var(--red-deep)] underline underline-offset-4"
          >
            ← Reality #{neighbors.prev.realityRank} {neighbors.prev.shortName}
          </button>
        ) : (
          <span />
        )}
        {neighbors.next && (
          <button
            type="button"
            onClick={() => onOpenUniversity(neighbors.next)}
            className="text-[var(--red-deep)] underline underline-offset-4"
          >
            Reality #{neighbors.next.realityRank} {neighbors.next.shortName} →
          </button>
        )}
      </div>
    </div>
  );
}
