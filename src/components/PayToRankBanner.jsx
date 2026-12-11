import { useState } from "react";
import { CreditCard, FileWarning, Crown, MailWarning, Building2, CheckCircle2 } from "lucide-react";

const FLAWS = [
  {
    icon: CreditCard,
    title: "1. Pay-to-Rank \"Survey Curation\" Consulting",
    badge: "💸 PAID CIRCUS",
    body: "Schools can submit their OWN survey contact lists—and QS literally sells a paid consulting service to help 'curate' that list. Whole university departments exist just to farm QS KPIs.",
    color: "border-rose-500/40 bg-rose-950/20 text-rose-300",
  },
  {
    icon: MailWarning,
    title: "2. The 45% Email Survey Echo Chamber",
    badge: "📧 30 FOREIGN UNIS?",
    body: "Respondents pick 10 domestic + 30 foreign unis. Nobody knows 30 foreign schools, so they just copy-paste last year's list—while 30+ elite US unis cannibalize each other for 10 domestic slots.",
    color: "border-amber-500/40 bg-amber-950/20 text-amber-300",
  },
  {
    icon: FileWarning,
    title: "3. Self-Contradicting Math (Vandy #265 vs UNSW #19)",
    badge: "🤡 30/100 REP?!",
    body: "QS gives Vanderbilt 30/100 Employer Rep (ranked #265) & Dartmouth #270—yet Vanderbilt beats UNSW (#19, 82k students vs 14k) in Nature Index research volume. Pure comedy.",
    color: "border-yellow-400/40 bg-yellow-950/20 text-yellow-300",
  },
  {
    icon: Crown,
    title: "4. The \"Crown & Dependencies\" Bias",
    badge: "🇬🇧🇦🇺🇨🇦🇳🇿",
    body: "London-based QS shamelessly inflates UK, Australia, Canada & NZ. Meanwhile HK schools count mainlanders as 'international' and Gulf schools poach foreign profs for 100/100 Global Engagement.",
    color: "border-purple-500/40 bg-purple-950/20 text-purple-300",
  },
];

export default function PayToRankBanner() {
  const [bought, setBought] = useState(false);

  return (
    <section className="rounded-2xl border-2 border-rose-500/40 bg-[#120D10] p-4 sm:p-5">
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-white/10 pb-3 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-400">
            <Building2 className="h-3 w-3" />
            <span>LEAKED QS BUSINESS MODEL</span>
          </div>
          <h2 className="text-base font-black text-white sm:text-lg">
            Why QS Is Fundamentally Flawed (And Basically Pay-to-Rank)
          </h2>
        </div>

        <button
          onClick={() => setBought((v) => !v)}
          className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-black transition ${
            bought
              ? "border border-emerald-400 bg-emerald-500/20 text-emerald-300"
              : "bg-gradient-to-r from-rose-500 to-amber-500 text-black shadow-lg hover:brightness-110"
          }`}
        >
          {bought ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              <span>INVOICE PAID! Welcome to QS Top 20™</span>
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4" />
              <span>💳 Buy QS &ldquo;Survey Curation&rdquo; ($49,999)</span>
            </>
          )}
        </button>
      </div>

      {bought && (
        <div className="mb-4 rounded-lg border border-emerald-400/50 bg-emerald-950/30 p-3 text-xs text-emerald-200">
          <strong>🧾 RECEIPT #QS-2026-CIRCUS:</strong> Thank you for purchasing QS Paid Consulting™! Our team has &ldquo;curated&rdquo; 400 friendly HR contacts, counted your cafeteria recycling bins as 100.0 Sustainability, and bumped your regional degree mill from #265 to #19 (ahead of Princeton &amp; Yale).
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FLAWS.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className={`rounded-xl border p-3 ${f.color}`}>
              <div className="mb-1.5 flex items-center justify-between gap-1">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] font-black">
                  {f.badge}
                </span>
              </div>
              <h3 className="mb-1 text-xs font-black text-white">{f.title}</h3>
              <p className="text-[11px] leading-relaxed text-zinc-300">{f.body}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
