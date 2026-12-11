import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  Search,
  Trophy,
  Flame,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Skull,
  X,
  Scale,
} from "lucide-react";
import { UNIVERSITIES } from "./data/universities";
import { searchUniversities } from "./lib/search";
import { loadVotes, saveVotes, toggleVote } from "./lib/votes";
import SatireTicker from "./components/SatireTicker";
import RigSliders, { SIM_PRESETS, calcBullshitScore } from "./components/RigSliders";
import SimulatorFX from "./components/SimulatorFX";
import AuditCard from "./components/AuditCard";
import CursorFX from "./components/CursorFX";
import PayToRankBanner from "./components/PayToRankBanner";
import { CompareTray, CompareView } from "./components/CompareTray";
import { AboutPage, MethodologyPage, PrivacyPage } from "./components/InfoPages";
import { COPY } from "./lib/i18n";

const REGIONS = ["All", "North America", "UK", "Asia", "Hong Kong", "Australia", "Europe"];

// "Hong Kong" is a shortcut filter, not a region field: HK schools
// carry region "Asia" and country "Hong Kong" in the data.
const matchesRegion = (u, region) =>
  region === "All" ||
  (region === "Hong Kong" ? u.country === "Hong Kong" : u.region === region);

// Hall of Shame stats use the renumbered Reality Ranks (unique 1–191;
// see scripts/validate-data.mjs). Old copy said Sydney #58 / Georgia
// Tech #17 / Melbourne #52 / Imperial #11 — those were the duplicated,
// non-sequential ranks. The opinions didn't change; the numbering did.
const HALL_OF_SHAME = [
  {
    badge: "🏆 GOLD MEDAL IN METRIC GAMING",
    school: "UniMelb",
    stat: "QS #13 → Reality #72 (-59)",
    quip: "Ranked above Princeton, Yale & CMU via 100% Sustainability PDFs.",
    search: "UniMelb",
  },
  {
    badge: "🤡 MOST CRIMINAL SNUB",
    school: "Georgia Tech",
    stat: "QS #114 → Reality #21 (+93)",
    quip: "Feeds half of Silicon Valley; QS thinks it's worse than Nottingham.",
    search: "Georgia Tech",
  },
  {
    badge: "💸 CASH-COW INDUSTRIAL COMPLEX",
    school: "USYD",
    stat: "QS #18 → Reality #81 (-63)",
    quip: "Pay $55k/yr for sandstone Instagrams and 90% intl group projects.",
    search: "USYD",
  },
  {
    badge: "🏰 MOLDY STUDIO #2",
    school: "Imperial",
    stat: "QS #2 → Reality #12 (-10)",
    quip: "Above Stanford & Harvard in QS; #1 in £1,800/mo South Ken closets.",
    search: "Imperial",
  },
];

function useHashRoute() {
  const read = () => {
    const h = window.location.hash.replace(/^#\/?/, "");
    return ["about", "methodology", "privacy"].includes(h) ? h : "";
  };
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => {
      // #uni=<id> deep links are handled by App's deep-link effect
      // (scroll to that school's card), not by the page router.
      if (window.location.hash.startsWith("#uni=")) return;
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return route;
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("qswtf_lang") === "zh" ? "zh" : "en";
    } catch {
      return "en";
    }
  });
  const [mode, setMode] = useState("reality"); // "reality" | "delusion"
  const [simWeights, setSimWeights] = useState(SIM_PRESETS.qs);
  const [sortBy, setSortBy] = useState("rank"); // "rank" | "hot" | "frauds" | "snubs"
  const [region, setRegion] = useState("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(15);
  const [slamKey, setSlamKey] = useState(0);
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const route = useHashRoute();
  const [deepLinkId, setDeepLinkId] = useState(null);

  // Deep link: https://qs.wtf/#uni=<id> opens straight to that
  // school's card. Filter to it via its short name (exact search
  // match), then scroll the card into view once rendered.
  useEffect(() => {
    const readUni = () => {
      const m = window.location.hash.match(/^#uni=([a-z0-9_-]+)/i);
      if (!m) return;
      const uni = UNIVERSITIES.find((u) => u.id === m[1].toLowerCase());
      if (!uni) return;
      setRegion("All");
      setSearch(uni.shortName);
      setDeepLinkId(uni.id);
    };
    readUni();
    window.addEventListener("hashchange", readUni);
    return () => window.removeEventListener("hashchange", readUni);
  }, []);

  // Scroll once per deep link — don't yank the user back to the card
  // if they later clear the filter and browse the full list.
  const deepLinkScrolledRef = useRef(null);
  useEffect(() => {
    if (!deepLinkId || deepLinkScrolledRef.current === deepLinkId) return;
    const el = document.getElementById(`uni-${deepLinkId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    deepLinkScrolledRef.current = deepLinkId;
  }, [deepLinkId, visibleCount, debouncedSearch]);

  const [zhMap, setZhMap] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem("qswtf_lang", lang);
    } catch {}
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    if (lang === "zh" && !zhMap) {
      import("./data/zh_universities.json")
        .then((m) => setZhMap(m.default || m))
        .catch(() => {});
    }
  }, [lang, zhMap]);

  const localizedUniversities = useMemo(() => {
    if (lang !== "zh" || !zhMap) return UNIVERSITIES;
    return UNIVERSITIES.map((u) => {
      const zh = zhMap[u.id];
      if (!zh) return u;
      return {
        ...u,
        name: zh.name || u.name,
        country: zh.country || u.country,
        delusion: { ...u.delusion, ...(zh.delusion || {}) },
        reality: { ...u.reality, ...(zh.reality || {}) },
        honors: u.honors ? { ...u.honors, ...(zh.honors || {}) } : u.honors,
        comments: (u.comments || []).map((c) => {
          const zc = (zh.comments || []).find((x) => x.id === c.id);
          return zc ? { ...c, flair: zc.flair || c.flair, body: zc.body || c.body } : c;
        }),
      };
    });
  }, [lang, zhMap]);

  const t = COPY[lang] || COPY.en;
  const simBullshitScore = calcBullshitScore(simWeights);

  // Votes: real persistent counts (src/lib/votes.js). Old code only
  // persisted which button you pressed; counts were fake seeds.
  const [votes, setVotes] = useState(loadVotes);
  useEffect(() => saveVotes(votes), [votes]);
  const handleToggleVote = useCallback((id, side) => {
    setVotes((prev) => toggleVote(prev, id, side));
  }, []);

  const [userComments, setUserComments] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("qswtf_comments") || "{}");
    } catch {
      return {};
    }
  });
  useEffect(() => {
    localStorage.setItem("qswtf_comments", JSON.stringify(userComments));
  }, [userComments]);

  // Debounced search (old bug: every keystroke re-filtered 191 cards).
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 150);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setVisibleCount(15);
  }, [mode, sortBy, region, debouncedSearch]);

  // Scroll-reveal: IntersectionObserver adds .in to .reveal cards.
  // Fallback timer reveals everything after 800ms so cards can never
  // get stuck invisible if the observer never fires.
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    els.forEach((el) => io.observe(el));
    const fallback = setTimeout(() => {
      document.querySelectorAll(".reveal:not(.in)").forEach((el) => el.classList.add("in"));
    }, 800);
    return () => {
      io.disconnect();
      clearTimeout(fallback);
    };
  }, [visibleCount, debouncedSearch, mode, sortBy, region, route]);

  const handleAddComment = (id, body) => {
    const newComment = {
      id: `u_${Date.now()}`,
      author: "anon_auditor",
      flair: mode === "reality" ? "Reality Check" : "QS Copium",
      body,
      upvotes: 1,
      timeAgo: "just now",
    };
    setUserComments((prev) => ({
      ...prev,
      [id]: [newComment, ...(prev[id] || [])],
    }));
  };

  const handleToggleCompare = useCallback((uni) => {
    setCompareIds((prev) => {
      if (prev.includes(uni.id)) return prev.filter((id) => id !== uni.id);
      if (prev.length >= 2) return [prev[1], uni.id]; // oldest drops out
      return [...prev, uni.id];
    });
  }, []);

  // Relevance-ranked search (src/lib/search.js). Old bug: flat
  // .includes() OR over name/country/roast/headline — "sydney" matched
  // UTS and Macquarie via roast text, "the" matched nearly everything.
  const results = useMemo(() => {
    const q = debouncedSearch.trim();
    let base = localizedUniversities.filter((u) => matchesRegion(u, region));
    if (!q) return base.map((u) => ({ uni: u, score: 0, reason: "", field: "" }));
    return searchUniversities(base, q);
  }, [localizedUniversities, region, debouncedSearch]);

  const filteredAndSorted = useMemo(() => {
    const list = [...results];
    list.sort((a, b) => {
      const x = a.uni;
      const y = b.uni;
      if (sortBy === "rank") {
        // Search relevance wins over rank order when searching.
        if (debouncedSearch.trim()) return b.score - a.score;
        return mode === "reality"
          ? x.realityRank - y.realityRank
          : x.delusionRank - y.delusionRank;
      }
      if (sortBy === "hot") return y.karma - x.karma;
      if (sortBy === "frauds") return x.qsRank - x.realityRank - (y.qsRank - y.realityRank);
      if (sortBy === "snubs") return y.qsRank - y.realityRank - (x.qsRank - x.realityRank);
      return 0;
    });
    return list;
  }, [results, mode, sortBy, debouncedSearch]);

  const isReality = mode === "reality";
  const visibleResults = filteredAndSorted.slice(0, visibleCount);
  const remaining = filteredAndSorted.length - visibleResults.length;
  const comparePicked = compareIds
    .map((id) => localizedUniversities.find((u) => u.id === id))
    .filter(Boolean);

  const searchInput = (id, extraClass) => (
    <div className={`relative ${extraClass}`}>
      <label htmlFor={id} className="sr-only">
        {t.searchLabel}
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]" />
      <input
        id={id}
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t.searchPlaceholder}
        className="w-full rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] py-1.5 pl-9 pr-8 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-[var(--red)] focus:outline-none"
      />
      {search && (
        <button
          onClick={() => setSearch("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] hover:text-[var(--ink)]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isReality ? "mode-reality" : "mode-delusion"
      } bg-[var(--paper)] text-[var(--ink)]`}
    >
      <CursorFX mode={mode} />
      <SimulatorFX weights={simWeights} bullshitScore={simBullshitScore} lang={lang} />
      <SatireTicker isReality={isReality} lang={lang} />

      {/* Top strip — counter-site style */}
      <div className="border-b-[3px] border-[var(--line)] bg-[var(--paper-2)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 text-[13px] font-bold sm:px-4">
          <span className="font-display text-base font-black tracking-wide">
            QS.WTF <em className="not-italic text-[var(--red)]">{t.topStripTitle}</em>
          </span>
          <span className="text-[var(--ink-soft)]">
            {t.topStripNotePrefix} <b className="text-[var(--ink)]">{t.topStripNoteMid}</b> ·{" "}
            {t.topStripNoteRight}
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b-[3px] border-[var(--line)] bg-[var(--paper)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-3">
          <a
            href="#/"
            onClick={() => {
              setSearch("");
              setRegion("All");
              setSortBy("rank");
            }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left sm:flex-initial"
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[2.5px] border-[var(--line)] text-sm font-black tracking-tighter shadow-[3px_3px_0_var(--line)] sm:h-10 sm:w-10 sm:text-base ${
                isReality ? "bg-[var(--gold)] text-[#16130e]" : "bg-[var(--red)] text-white"
              }`}
            >
              QS?
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-base font-black tracking-tight sm:text-lg">
                <span>QS.WTF</span>
                <span className="hidden rounded border-2 border-[var(--red)] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--red)] sm:inline">
                  {isReality ? t.headerBadgeReality : t.headerBadgeDelusion}
                </span>
              </div>
              <div className="truncate text-[11px] font-medium text-[var(--ink-soft)]">
                {t.headerSubtitle(UNIVERSITIES.length)}
              </div>
            </div>
          </a>

          <div className="hidden max-w-sm flex-1 md:block">{searchInput("search-desktop", "")}</div>

          {/* Language Switcher (stays on row 1 on mobile) */}
          <div
            className="flex shrink-0 items-center rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] p-0.5 sm:order-2"
            role="group"
            aria-label="Language"
          >
            <button
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded px-2 py-1 text-[11px] font-black transition ${
                lang === "en"
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLang("zh")}
              aria-pressed={lang === "zh"}
              className={`rounded px-2 py-1 text-[11px] font-black transition ${
                lang === "zh"
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              {lang === "zh" ? "中文" : "ZH"}
            </button>
          </div>

          {/* Delusion / Reality Mode Toggle (clean full-width row on mobile, inline on sm+) */}
          <div
            className="flex w-full items-center rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] p-1 sm:order-3 sm:w-auto"
            role="group"
            aria-label="Ranking mode"
          >
            <button
              onClick={() => setMode("delusion")}
              aria-pressed={!isReality}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-black transition-all sm:flex-initial sm:px-3 ${
                !isReality ? "bg-[var(--red)] text-white shadow" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.modeDelusion}</span>
            </button>
            <button
              onClick={() => setMode("reality")}
              aria-pressed={isReality}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-black transition-all sm:flex-initial sm:px-3 ${
                isReality ? "bg-[var(--gold)] text-[#16130e] shadow" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              <span>{t.modeReality}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="delusion-stage mx-auto max-w-6xl space-y-5 px-3 py-6 sm:px-4">
        {route === "about" ? (
          <AboutPage lang={lang} />
        ) : route === "methodology" ? (
          <MethodologyPage lang={lang} />
        ) : route === "privacy" ? (
          <PrivacyPage lang={lang} />
        ) : (
          <>
            {/* Hero */}
            <section className="paper-card relative overflow-hidden p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="max-w-3xl">
                  <span className="kicker">
                    {isReality ? t.kickerReality : t.kickerDelusion}
                  </span>
                  <h1 className="font-display mb-2 mt-4 text-2xl leading-tight sm:text-4xl">
                    {isReality ? t.heroTitleReality : t.heroTitleDelusion}
                  </h1>
                  <p className="text-sm leading-relaxed text-[var(--ink-soft)] sm:text-base">
                    {isReality ? t.heroDescReality : t.heroDescDelusion}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a href="#ranking" className="btn-hard btn-red">
                      {t.ctaAudit}
                    </a>
                    <button type="button" className="btn-hard" onClick={() => setSlamKey((k) => k + 1)}>
                      {t.ctaStamp}
                    </button>
                  </div>
                </div>
                <div className="shrink-0 self-start">
                  <div key={slamKey} className="stamp slam" aria-hidden="true">
                    <span className="small">{t.stampTop}</span>
                    <span className="big">{isReality ? t.stampReality : t.stampDelusion}</span>
                    <span className="small">{t.stampBottom}</span>
                  </div>
                </div>
              </div>

              {/* Ledger strip — counter-site style */}
              <div className="ledger mt-6" aria-label="Key numbers">
                {t.ledger.map((item) => (
                  <div key={item.num}>
                    <div className="num">{item.num}</div>
                    <div className="lab">{item.lab}</div>
                  </div>
                ))}
              </div>

              {/* Hall of Shame */}
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {HALL_OF_SHAME.map((card) => (
                  <button
                    key={card.school}
                    onClick={() => {
                      setRegion("All");
                      setSearch(card.search);
                    }}
                    className="paper-card-sm rounded-xl p-3 text-left transition hover:-translate-y-0.5"
                  >
                    <div className="mb-1 text-[10px] font-black uppercase tracking-wider text-[var(--red-deep)]">
                      {card.badge}
                    </div>
                    <div className="text-sm font-black">{card.school}</div>
                    <div className="mb-1 font-mono text-xs font-bold">{card.stat}</div>
                    <p className="text-[11px] leading-snug text-[var(--ink-soft)]">{card.quip}</p>
                  </button>
                ))}
              </div>
            </section>

            <RigSliders
              weights={simWeights}
              onChangeWeights={setSimWeights}
              bullshitScore={simBullshitScore}
              lang={lang}
            />
            <PayToRankBanner lang={lang} />

            <div className="md:hidden">{searchInput("search-mobile", "")}</div>

            {/* Sort & Region Controls */}
            <div id="ranking" className="paper-card-sm flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sort order">
                {[
                  { id: "rank", label: isReality ? t.sortRankReality : t.sortRankDelusion, icon: Trophy },
                  { id: "frauds", label: t.sortFrauds, icon: TrendingDown },
                  { id: "snubs", label: t.sortSnubs, icon: TrendingUp },
                  { id: "hot", label: t.sortHot, icon: Flame },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = sortBy === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setSortBy(tab.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-black transition ${
                        active
                          ? "border-[var(--line)] bg-[var(--gold)] text-[#16130e]"
                          : "border-[var(--line-soft)] bg-[var(--paper-2)] text-[var(--ink-soft)] hover:text-[var(--ink)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label="Region filter">
                {REGIONS.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRegion(r)}
                    aria-pressed={region === r}
                    className={`shrink-0 rounded-md border-2 px-2.5 py-1 text-xs font-bold transition ${
                      region === r
                        ? "border-[var(--line)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--line-soft)] bg-[var(--paper-2)] text-[var(--ink-soft)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {t.regions[r] || r}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Filter Banner */}
            {(debouncedSearch || region !== "All") && (
              <div className="flex items-center justify-between rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] px-4 py-2 text-xs">
                <span>
                  Auditing <strong>{filteredAndSorted.length}</strong> universities
                  {region !== "All" ? ` in ${region}` : ""}
                  {debouncedSearch
                    ? ` matching "${debouncedSearch}" — ranked by relevance, best match first`
                    : ""}
                </span>
                <button
                  onClick={() => {
                    setSearch("");
                    setRegion("All");
                  }}
                  className="font-bold text-[var(--red-deep)] hover:underline"
                >
                  Reset Filters
                </button>
              </div>
            )}

            {/* Audit Dossier Feed */}
            <section className="space-y-4" aria-live="polite">
              <div className="sec-head">
                <span className="no">§ 01</span>
                <h2 className="font-display text-2xl sm:text-3xl">
                  {debouncedSearch ? t.searchResultsTitle(filteredAndSorted.length) : t.sectionTitle}
                </h2>
              </div>
              {filteredAndSorted.length === 0 ? (
                <div className="paper-card p-10 text-center">
                  <p className="mb-1 text-base font-black">
                    No universities found in the audit database.
                  </p>
                  <p className="text-sm text-[var(--ink-soft)]">
                    {debouncedSearch
                      ? `Nothing matched "${debouncedSearch}" — try a name, a short name like MIT or USYD, or a country. Common words like "the" don't narrow anything down.`
                      : "Either it's outside the QS Top 200, or it didn't pay enough for an ESG survey."}
                  </p>
                  <button
                    onClick={() => {
                      setSearch("");
                      setRegion("All");
                    }}
                    className="btn-hard mt-4"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                visibleResults.map(({ uni, ...match }) => (
                  <AuditCard
                    key={uni.id}
                    uni={uni}
                    mode={mode}
                    lang={lang}
                    votes={votes}
                    onToggleVote={handleToggleVote}
                    userComments={userComments[uni.id] || []}
                    onAddComment={handleAddComment}
                    compareSelected={compareIds.includes(uni.id)}
                    onToggleCompare={handleToggleCompare}
                    match={match}
                    query={debouncedSearch}
                  />
                ))
              )}
            </section>

            {remaining > 0 && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button onClick={() => setVisibleCount((c) => c + 25)} className="btn-hard btn-red">
                  {t.loadMore(remaining)}
                </button>
                <button onClick={() => setVisibleCount(filteredAndSorted.length)} className="btn-hard">
                  {t.showAll(filteredAndSorted.length)}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="mt-12 border-t-[3px] border-[var(--line)] py-6 text-center text-xs text-[var(--ink-soft)]">
        <p className="font-semibold text-[var(--ink)]">
          {t.footerDisclaimer}
        </p>
        <p className="mt-1">{t.footerSub}</p>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-bold">
          <a href="#/about" className="text-[var(--red-deep)] underline underline-offset-4">{t.footerLinks.about}</a>
          <a href="#/methodology" className="text-[var(--red-deep)] underline underline-offset-4">{t.footerLinks.methodology}</a>
          <a href="#/privacy" className="text-[var(--red-deep)] underline underline-offset-4">{t.footerLinks.privacy}</a>
          <a href="/sitemap.xml" className="text-[var(--red-deep)] underline underline-offset-4">{t.footerLinks.sitemap}</a>
          <a href="https://github.com/lingzidi/qs-wtf" className="text-[var(--red-deep)] underline underline-offset-4">{t.footerLinks.github}</a>
        </p>
        <p className="mt-2">{t.footerMeta}</p>
      </footer>

      <CompareTray
        picked={comparePicked}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onOpen={() => setCompareOpen(true)}
        onClear={() => setCompareIds([])}
        lang={lang}
      />
      {compareOpen && comparePicked.length === 2 && (
        <CompareView a={comparePicked[0]} b={comparePicked[1]} onClose={() => setCompareOpen(false)} lang={lang} />
      )}
      <div className="flex items-center justify-center gap-1.5 pb-6 text-[11px] text-[var(--ink-soft)]">
        <Scale className="h-3 w-3" />
        <span>{t.compareHint}</span>
      </div>
    </div>
  );
}
