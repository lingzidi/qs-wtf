const TICKER_ITEMS = {
  en: [
    "💸 PAY-TO-RANK: Schools submit their own survey contact lists—and QS sells paid consulting to 'curate' them",
    "🤡 MATH CONTRADICTION: QS ranks Vanderbilt #265 (30/100 Employer Rep) while UNSW (#19) loses to Vandy in Nature Index research",
    "👑 CROWN & DEPENDENCIES BIAS: UK, Australia, Canada & NZ blatantly inflated in London-based QS rankings",
    "📧 45% EMAIL ECHO CHAMBER: Asking profs to name '30 foreign unis' = copy-pasting last year's list while US T30s cannibalize 10 domestic slots",
    "🇦🇪 POACHING METRIC: 'International Faculty Ratio' literally rewards Gulf universities poaching foreign profs & HK counting mainlanders",
    "🚨 BREAKING: QS adds 'Campus Oat-Milk Latte Availability' (15% weight) — University of Melbourne surges to #2",
    "🏰 IMPERIAL #2: Ranked above Stanford & Harvard in QS; ranked #1 in £1,800/mo moldy South Ken studios",
  ],
  zh: [
    "💸 付費買排行：學校自提問卷聯絡名單，QS 還貼心販售「問卷名單策展顧問服務」",
    "🤡 數學矛盾：范德堡大學雇主聲譽僅 30/100（總榜 #265），Nature Index 研究量卻贏過 8.2 萬人的 UNSW (#19)",
    "👑 大英國協偏袒：總部設在倫敦的 QS 毫不掩飾地把英、澳、加、紐集體灌水",
    "📧 45% 問卷回音室：逼教授填 30 所外國大學＝直接抄去年榜單，美國前 30 名被迫互搶 10 個國內名額",
    "🇦🇪 挖角指標：國際教師比例本質上是獎勵海灣國家重金挖外籍教授，以及香港把中國大陸師生算成外國人",
    "🚨 快訊：QS 新增「校園燕麥奶拿鐵供應度」（權重 15%），墨爾本大學狂飆至世界第 2",
    "🏰 帝國理工 #2：在 QS 贏過史丹佛與哈佛，同時蟬聯倫敦 £1,800/月發霉單人房第 1 名",
  ],
};

export default function SatireTicker({ isReality, lang = "en" }) {
  const items = TICKER_ITEMS[lang] || TICKER_ITEMS.en;
  return (
    <div
      className={`overflow-hidden border-b py-1.5 text-xs font-bold tracking-wide ${
        isReality
          ? "border-yellow-400/30 bg-yellow-400 text-black"
          : "border-amber-400/30 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-black"
      }`}
    >
      <div className="animate-marquee flex whitespace-nowrap">
        {[...items, ...items].map((item, idx) => (
          <span key={idx} className="mx-8 inline-flex items-center gap-2">
            <span>{item}</span>
            <span className="opacity-40">///</span>
          </span>
        ))}
      </div>
    </div>
  );
}
