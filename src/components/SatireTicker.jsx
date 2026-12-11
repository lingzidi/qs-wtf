const TICKER_ITEMS = [
  "💸 PAY-TO-RANK: Schools submit their own survey contact lists—and QS sells paid consulting to 'curate' them",
  "🤡 MATH CONTRADICTION: QS ranks Vanderbilt #265 (30/100 Employer Rep) while UNSW (#19) loses to Vandy in Nature Index research",
  "👑 CROWN & DEPENDENCIES BIAS: UK, Australia, Canada & NZ blatantly inflated in London-based QS rankings",
  "📧 45% EMAIL ECHO CHAMBER: Asking profs to name '30 foreign unis' = copy-pasting last year's list while US T30s cannibalize 10 domestic slots",
  "🇦🇪 POACHING METRIC: 'International Faculty Ratio' literally rewards Gulf universities poaching foreign profs & HK counting mainlanders",
  "🚨 BREAKING: QS adds 'Campus Oat-Milk Latte Availability' (15% weight) — University of Melbourne surges to #2",
  "🏰 IMPERIAL #2: Ranked above Stanford & Harvard in QS; ranked #1 in £1,800/mo moldy South Ken studios",
];

export default function SatireTicker({ isReality }) {
  return (
    <div
      className={`overflow-hidden border-b py-1.5 text-xs font-bold tracking-wide ${
        isReality
          ? "border-yellow-400/30 bg-yellow-400 text-black"
          : "border-amber-400/30 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-black"
      }`}
    >
      <div className="animate-marquee flex whitespace-nowrap">
        {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
          <span key={idx} className="mx-8 inline-flex items-center gap-2">
            <span>{item}</span>
            <span className="opacity-40">///</span>
          </span>
        ))}
      </div>
    </div>
  );
}
