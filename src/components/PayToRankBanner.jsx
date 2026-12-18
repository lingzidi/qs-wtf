import { useState } from "react";
import { CreditCard, FileWarning, Crown, MailWarning, Building2, CheckCircle2 } from "lucide-react";

const CONTENT = {
  en: {
    tag: "EXHIBITS A–D · QS BUSINESS MODEL",
    title: "Four exhibits: where the QS formula can be bought or gamed",
    buyBtn: "Buy QS “Survey Curation” ($49,999)",
    paidBtn: "INVOICE PAID! Welcome to QS Top 20™",
    receiptPrefix: "№ RECEIPT #QS-2026-CIRCUS:",
    receiptBody:
      "Thank you for purchasing QS Paid Consulting™! Our team has “curated” 400 friendly HR contacts, counted your cafeteria recycling bins as 100.0 Sustainability, and bumped your regional degree mill from #265 to #19 (ahead of Princeton & Yale).",
    flaws: [
      {
        icon: CreditCard,
        title: "1. Pay-to-Rank \"Survey Curation\" Consulting",
        badge: "† PAID CIRCUS",
        stat: "$49,999",
        statLabel: "survey curation, sold by QS itself",
        body: "Schools can submit their OWN survey contact lists—and QS literally sells a paid consulting service to help 'curate' that list. Whole university departments exist just to farm QS KPIs.",
      },
      {
        icon: MailWarning,
        title: "2. The 45% Email Survey Echo Chamber",
        badge: "† 30 FOREIGN?",
        stat: "45%",
        statLabel: "of the rank rides on email surveys",
        body: "Respondents pick 10 domestic + 30 foreign unis. Nobody knows 30 foreign schools, so they just copy-paste last year's list—while 30+ elite US unis cannibalize each other for 10 domestic slots.",
      },
      {
        icon: FileWarning,
        title: "3. Self-Contradicting Math (Vandy #265 vs UNSW #19)",
        badge: "† 30/100 REP?!",
        stat: "#265 vs #19",
        statLabel: "Vandy research beats UNSW, rank says no",
        body: "QS gives Vanderbilt 30/100 Employer Rep (ranked #265) & Dartmouth #270—yet Vanderbilt beats UNSW (#19, 82k students vs 14k) in Nature Index research volume. Pure comedy.",
      },
      {
        icon: Crown,
        title: "4. The \"Crown & Dependencies\" Bias",
        badge: "UK · AU · CA · NZ",
        stat: "4 countries",
        statLabel: "UK · AU · CA · NZ get the home bias",
        body: "London-based QS shamelessly inflates UK, Australia, Canada & NZ. Meanwhile HK schools count mainlanders as 'international' and Gulf schools poach foreign profs for 100/100 Global Engagement.",
      },
    ],
  },
  zh: {
    tag: "證物 A–D · QS 商業模式",
    title: "四件證物：QS 公式邊度可以買、邊度可以刷",
    buyBtn: "購買 QS「問卷名單策展」($49,999)",
    paidBtn: "發票已付！歡迎來到 QS 世界前 20™",
    receiptPrefix: "№ 收據 #QS-2026-CIRCUS：",
    receiptBody:
      "感謝購買 QS 付費顧問服務™！我們已為您「策展」400 位友善 HR 聯絡人、把貴校餐廳回收桶計入 100.0 永續指標，並將您從第 265 名火速拉升至第 19 名（正式超越普林斯頓與耶魯）。",
    flaws: [
      {
        icon: CreditCard,
        title: "1. 付費「問卷策展」顧問服務",
        badge: "† 課金刷榜",
        stat: "$49,999",
        statLabel: "QS 親自賣嘅問卷策展",
        body: "學校可以自己提交問卷聯絡名單——而 QS 官方更直接販售付費顧問服務幫你「優化名單」。不少大學甚至設有專職部門專門刷 QS KPI。",
      },
      {
        icon: MailWarning,
        title: "2. 45% Email 問卷回音室",
        badge: "† 30 所外國大學？",
        stat: "45%",
        statLabel: "排名押喺 Email 問卷上面",
        body: "受訪者要選出 10 所國內 + 30 所國外大學。沒人真的認識 30 所外國學校，只好直接抄去年榜單；同時 30+ 所美國頂大被迫互搶區區 10 個國內名額。",
      },
      {
        icon: FileWarning,
        title: "3. 自相矛盾的數學（范德堡 #265 vs UNSW #19）",
        badge: "† 聲譽 30/100？",
        stat: "#265 vs #19",
        statLabel: "范德堡研究贏 UNSW，排名話唔係",
        body: "QS 只給范德堡 30/100 雇主聲譽（總榜 #265）、達特茅斯 #270——但范德堡僅 1.4 萬人在 Nature Index 研究量卻贏過 8.2 萬人的 UNSW (#19)。純屬喜劇。",
      },
      {
        icon: Crown,
        title: "4. 「大英國協與皇家屬地」主場偏見",
        badge: "英 · 澳 · 加 · 紐",
        stat: "4 國",
        statLabel: "英·澳·加·紐主場加成",
        body: "總部位於倫敦的 QS 毫不掩飾地狂灌英、澳、加、紐；香港學校把中國大陸師生算進「國際化」，海灣大學則靠重金挖角外籍教授刷滿 100/100 全球參與度。",
      },
    ],
  },
};

export default function PayToRankBanner({ lang = "en" }) {
  const [bought, setBought] = useState(false);
  const t = CONTENT[lang] || CONTENT.en;
  const letters = ["A", "B", "C", "D"];

  return (
    <section aria-label={t.title}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="sec-stamp" aria-hidden="true">
            04
          </span>
          <div className="min-w-0">
            <p className="hud !text-[var(--red)]">{t.tag}</p>
            <h2 className="font-display max-w-3xl text-[clamp(26px,4.2vw,48px)] leading-tight">
              {t.title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setBought((v) => !v)}
          aria-pressed={bought}
          className={`btn-hard max-w-full !text-sm ${bought ? "btn-paper" : "btn-red"}`}
        >
          {bought ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>{t.paidBtn}</span>
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4" />
              <span>{t.buyBtn}</span>
            </>
          )}
        </button>
      </div>

      {bought && (
        <div className="mt-5 rounded-lg border-[3px] border-[var(--green)] bg-[var(--paper-2)] p-4 text-sm">
          <strong>{t.receiptPrefix}</strong> {t.receiptBody}
        </div>
      )}

      {/* Stacking exhibits: each flaw pins and the next slides over it. */}
      <div className="mt-6 space-y-5 pb-2">
        {t.flaws.map((f, i) => {
          const Icon = f.icon;
          return (
            <article
              key={f.title}
              className="exhibit-card paper-card overflow-hidden"
              style={{ "--stack": i }}
            >
              <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[132px_minmax(0,1fr)] lg:grid-cols-[132px_minmax(0,1fr)_230px]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[var(--line)] bg-[var(--sand-soft)] px-4 py-4 sm:flex-col sm:flex-nowrap sm:items-start sm:justify-center sm:border-b-0 sm:border-r-[3px] sm:px-5">
                  <span className="hud !text-[var(--red)]">
                    {lang === "zh" ? "證物" : "EXHIBIT"}
                  </span>
                  <span className="font-display text-6xl leading-none text-[var(--red)] sm:text-7xl">
                    {letters[i]}
                  </span>
                  <span className="max-w-full break-words rounded border-2 border-[var(--red)] px-1.5 py-0.5 text-center text-[10px] font-black text-[var(--red)] lg:hidden">
                    {f.badge}
                  </span>
                </div>
                <div className="min-w-0 p-4 sm:p-6">
                  <h3 className="font-display flex items-start gap-2 break-words text-xl leading-tight sm:text-2xl">
                    <Icon className="mt-1 h-5 w-5 shrink-0 text-[var(--red-deep)]" aria-hidden="true" />
                    {f.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-soft)]">
                    {f.body}
                  </p>
                  <p className="mt-3 font-mono text-[12px] font-black text-[var(--red-deep)] lg:hidden">
                    {f.stat} — {f.statLabel}
                  </p>
                </div>
                <div className="hidden flex-col items-start justify-center gap-2 border-l-[3px] border-dashed border-[var(--line-soft)] bg-[var(--sand-soft)] px-5 py-4 lg:flex">
                  <span className="max-w-full break-words rounded border-2 border-[var(--red)] px-1.5 py-0.5 text-[10px] font-black text-[var(--red)]">
                    {f.badge}
                  </span>
                  <span className="font-display text-[34px] leading-none text-[var(--red-deep)]">
                    {f.stat}
                  </span>
                  <span className="text-[12px] font-bold leading-snug text-[var(--ink-soft)]">
                    {f.statLabel}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className="hud mt-3 flex items-center gap-1.5">
        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
        {t.tag}
      </p>
    </section>
  );
}
