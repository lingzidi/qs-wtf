import { useState } from "react";
import { CreditCard, FileWarning, Crown, MailWarning, Building2, CheckCircle2 } from "lucide-react";

const CONTENT = {
  en: {
    tag: "LEAKED QS BUSINESS MODEL",
    title: "Why QS Is Fundamentally Flawed (And Basically Pay-to-Rank)",
    buyBtn: "💳 Buy QS “Survey Curation” ($49,999)",
    paidBtn: "INVOICE PAID! Welcome to QS Top 20™",
    receiptPrefix: "🧾 RECEIPT #QS-2026-CIRCUS:",
    receiptBody:
      "Thank you for purchasing QS Paid Consulting™! Our team has “curated” 400 friendly HR contacts, counted your cafeteria recycling bins as 100.0 Sustainability, and bumped your regional degree mill from #265 to #19 (ahead of Princeton & Yale).",
    flaws: [
      {
        icon: CreditCard,
        title: "1. Pay-to-Rank \"Survey Curation\" Consulting",
        badge: "💸 PAID CIRCUS",
        body: "Schools can submit their OWN survey contact lists—and QS literally sells a paid consulting service to help 'curate' that list. Whole university departments exist just to farm QS KPIs.",
      },
      {
        icon: MailWarning,
        title: "2. The 45% Email Survey Echo Chamber",
        badge: "📧 30 FOREIGN UNIS?",
        body: "Respondents pick 10 domestic + 30 foreign unis. Nobody knows 30 foreign schools, so they just copy-paste last year's list—while 30+ elite US unis cannibalize each other for 10 domestic slots.",
      },
      {
        icon: FileWarning,
        title: "3. Self-Contradicting Math (Vandy #265 vs UNSW #19)",
        badge: "🤡 30/100 REP?!",
        body: "QS gives Vanderbilt 30/100 Employer Rep (ranked #265) & Dartmouth #270—yet Vanderbilt beats UNSW (#19, 82k students vs 14k) in Nature Index research volume. Pure comedy.",
      },
      {
        icon: Crown,
        title: "4. The \"Crown & Dependencies\" Bias",
        badge: "🇬🇧🇦🇺🇨🇦🇳🇿",
        body: "London-based QS shamelessly inflates UK, Australia, Canada & NZ. Meanwhile HK schools count mainlanders as 'international' and Gulf schools poach foreign profs for 100/100 Global Engagement.",
      },
    ],
  },
  zh: {
    tag: "外流版 QS 商業模式",
    title: "為什麼 QS 排名從根本上就是一場付費馬戲團",
    buyBtn: "💳 購買 QS「問卷名單策展」($49,999)",
    paidBtn: "發票已付！歡迎來到 QS 世界前 20™",
    receiptPrefix: "🧾 收據 #QS-2026-CIRCUS：",
    receiptBody:
      "感謝購買 QS 付費顧問服務™！我們已為您「策展」400 位友善 HR 聯絡人、把貴校餐廳回收桶計入 100.0 永續指標，並將您從第 265 名火速拉升至第 19 名（正式超越普林斯頓與耶魯）。",
    flaws: [
      {
        icon: CreditCard,
        title: "1. 付費「問卷策展」顧問服務",
        badge: "💸 課金刷榜",
        body: "學校可以自己提交問卷聯絡名單——而 QS 官方更直接販售付費顧問服務幫你「優化名單」。不少大學甚至設有專職部門專門刷 QS KPI。",
      },
      {
        icon: MailWarning,
        title: "2. 45% Email 問卷回音室",
        badge: "📧 30 所外國大學？",
        body: "受訪者要選出 10 所國內 + 30 所國外大學。沒人真的認識 30 所外國學校，只好直接抄去年榜單；同時 30+ 所美國頂大被迫互搶區區 10 個國內名額。",
      },
      {
        icon: FileWarning,
        title: "3. 自相矛盾的數學（范德堡 #265 vs UNSW #19）",
        badge: "🤡 聲譽 30/100？",
        body: "QS 只給范德堡 30/100 雇主聲譽（總榜 #265）、達特茅斯 #270——但范德堡僅 1.4 萬人在 Nature Index 研究量卻贏過 8.2 萬人的 UNSW (#19)。純屬喜劇。",
      },
      {
        icon: Crown,
        title: "4. 「大英國協與皇家屬地」主場偏見",
        badge: "🇬🇧🇦🇺🇨🇦🇳🇿",
        body: "總部位於倫敦的 QS 毫不掩飾地狂灌英、澳、加、紐；香港學校把中國大陸師生算進「國際化」，海灣大學則靠重金挖角外籍教授刷滿 100/100 全球參與度。",
      },
    ],
  },
};

export default function PayToRankBanner({ lang = "en" }) {
  const [bought, setBought] = useState(false);
  const t = CONTENT[lang] || CONTENT.en;

  return (
    <section className="paper-card p-4 sm:p-5">
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-white/10 pb-3 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded border-2 border-[var(--red)] bg-[var(--paper-2)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--red)]">
            <Building2 className="h-3 w-3" />
            <span>{t.tag}</span>
          </div>
          <h2 className="font-display text-base font-black text-[var(--ink)] sm:text-lg">
            {t.title}
          </h2>
        </div>

        <button
          onClick={() => setBought((v) => !v)}
          className={`btn-hard shrink-0 !text-xs ${bought ? "" : "btn-red"}`}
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
        <div className="mb-4 rounded-lg border-2 border-emerald-600 bg-emerald-500/10 p-3 text-xs text-[var(--ink)]">
          <strong>{t.receiptPrefix}</strong> {t.receiptBody}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {t.flaws.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="paper-card-sm p-3">
              <div className="mb-1.5 flex items-center justify-between gap-1">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="rounded border-2 border-[var(--red)] px-1.5 py-0.5 text-[10px] font-black text-[var(--red)]">
                  {f.badge}
                </span>
              </div>
              <h3 className="mb-1 text-xs font-black text-[var(--ink)]">{f.title}</h3>
              <p className="text-[11px] leading-relaxed text-[var(--ink-soft)]">{f.body}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
