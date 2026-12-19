import { useState, useMemo, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import {
  Search,
  Trophy,
  TrendingDown,
  TrendingUp,
  X,
  Scale,
  Users,
} from "lucide-react";
import { UNIVERSITIES } from "./data/universities";
import { searchUniversities } from "./lib/search";
import { isPlainClick, universityPath } from "./lib/links";
import { computeRigged } from "./lib/rig";
import { getCommunityWeights, getDuelLeaderboard } from "./lib/api";
import SatireTicker from "./components/SatireTicker";
import Hero from "./components/Hero";
import ActOne from "./components/ActOne";
import HallOfShame from "./components/HallOfShame";
import RigSimulator from "./components/RigSimulator";
import SchoolDuel from "./components/SchoolDuel";
import ScatterChart from "./components/ScatterChart";
import PayToRankBanner from "./components/PayToRankBanner";
import AuditCard from "./components/AuditCard";
import UniversityPage from "./components/UniversityPage";
import AdminPage from "./components/AdminPage";
import CursorFX from "./components/CursorFX";
import TravelStamp from "./components/TravelStamp";
import FooterGame from "./components/FooterGame";
import { CompareTray, CompareView } from "./components/CompareTray";
import { AboutPage, MethodologyPage, PrivacyPage } from "./components/InfoPages";
import { COPY } from "./lib/i18n";

const REGIONS = ["All", "North America", "UK", "Asia", "Hong Kong", "Australia", "Europe", "Latin America", "Africa"];

// "Hong Kong" is a shortcut filter, not a region field: HK schools
// carry region "Asia" and country "Hong Kong" in the data.
const matchesRegion = (u, region) =>
  region === "All" ||
  (region === "Hong Kong" ? u.country === "Hong Kong" : u.region === region);

// Largest |QS − Reality| in the dataset — scales every card's delta bar.
const MAX_ABS_DELTA = Math.max(...UNIVERSITIES.map((u) => Math.abs(u.qsRank - u.realityRank)));

// Deep link present at load? Resolve it before first paint so the
// dossier card is already rendered and scrolled to — no hero flash.
const INITIAL_DEEP_LINK = (() => {
  const m = window.location.hash.match(/^#uni=([a-z0-9_-]+)/i);
  if (!m) return null;
  return UNIVERSITIES.find((u) => u.id === m[1].toLowerCase()) || null;
})();

const INFO_ROUTES = ["about", "methodology", "privacy"];

function resolveRouteFromLocation() {
  const hash = window.location.hash || "";
  const schoolHash = hash.match(/^#school=([a-z0-9_-]+)/i);
  if (schoolHash) return `university:${schoolHash[1].toLowerCase().replace(/_/g, "-")}`;
  const h = hash.replace(/^#\/?/, "");
  if (INFO_ROUTES.includes(h) || h === "admin") return h;
  const p = window.location.pathname.replace(/^\//, "").replace(/\/$/, "");
  if (INFO_ROUTES.includes(p) || p === "admin") return p;
  const uniPath = p.match(/^university\/([a-z0-9-]+)$/i);
  if (uniPath) return `university:${uniPath[1].toLowerCase()}`;
  return "";
}

function useInfoRoute() {
  const [route, setRoute] = useState(resolveRouteFromLocation);
  const navigate = useCallback((path) => {
    if (window.location.pathname + window.location.hash !== path) {
      window.history.pushState(null, "", path);
    }
    setRoute(resolveRouteFromLocation());
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const onNav = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#uni=")) {
        setRoute("");
        return;
      }
      const next = resolveRouteFromLocation();
      setRoute(next);
      if (next || hash === "#/" || hash === "#" || hash === "") {
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("hashchange", onNav);
    window.addEventListener("popstate", onNav);
    return () => {
      window.removeEventListener("hashchange", onNav);
      window.removeEventListener("popstate", onNav);
    };
  }, []);
  return [route, navigate];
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
  const [wipe, setWipe] = useState(null); // { to, phase: "in" | "out" }
  const wipeTimers = useRef([]);
  const [sortBy, setSortBy] = useState("rank"); // "rank" | "frauds" | "snubs"
  const [region, setRegion] = useState("All");
  const [search, setSearch] = useState(INITIAL_DEEP_LINK?.shortName || "");
  const [debouncedSearch, setDebouncedSearch] = useState(INITIAL_DEEP_LINK?.shortName || "");
  const [visibleCount, setVisibleCount] = useState(15);
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [route, navigate] = useInfoRoute();
  const [communityWeights, setCommunityWeights] = useState(null);
  const [duelData, setDuelData] = useState({ totalVotes: 0, ratings: [] });
  const [deepLinkId, setDeepLinkId] = useState(INITIAL_DEEP_LINK?.id || null);
  const [arrivedViaDeepLink, setArrivedViaDeepLink] = useState(
    Boolean(INITIAL_DEEP_LINK),
  );

  useEffect(() => {
    getCommunityWeights()
      .then((d) => setCommunityWeights(d))
      .catch(() => {});
    getDuelLeaderboard()
      .then((d) => setDuelData(d))
      .catch(() => {});
  }, []);

  const handleOpenUniversity = useCallback(
    (uni) => {
      if (!uni) return;
      navigate(universityPath(uni));
    },
    [navigate],
  );

  const handleDuelUpdated = useCallback(() => {
    getDuelLeaderboard()
      .then((d) => setDuelData(d))
      .catch(() => {});
  }, []);

  // Mode switch as a full-screen wipe reveal, not a tab swap: the new
  // world's colour sweeps across, the page repaints underneath, then
  // the wipe exits. Reduced motion switches instantly.
  const switchMode = useCallback(
    (next) => {
      if (next === mode) return;
      setVisibleCount(15);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setMode(next);
        return;
      }
      wipeTimers.current.forEach(clearTimeout);
      setWipe({ to: next, phase: "in" });
      wipeTimers.current = [
        setTimeout(() => {
          setMode(next);
          setWipe({ to: next, phase: "out" });
        }, 340),
        setTimeout(() => setWipe(null), 780),
      ];
    },
    [mode],
  );
  useEffect(() => () => wipeTimers.current.forEach(clearTimeout), []);

  // Deep link: https://qs.wtf/#uni=<id> opens straight to that
  // school's card. Filter to it via its short name (exact search
  // match), then scroll the card into view once rendered. The hero
  // balloon arrives pre-popped so nothing yanks around the landing.
  useEffect(() => {
    const readUni = () => {
      const m = window.location.hash.match(/^#uni=([a-z0-9_-]+)/i);
      if (!m) return;
      const uni = UNIVERSITIES.find((u) => u.id === m[1].toLowerCase());
      if (!uni) return;
      setArrivedViaDeepLink(true);
      setRegion("All");
      setSearch(uni.shortName);
      setDebouncedSearch(uni.shortName);
      setVisibleCount(15);
      setDeepLinkId(uni.id);
    };
    readUni();
    window.addEventListener("hashchange", readUni);
    return () => window.removeEventListener("hashchange", readUni);
  }, []);

  // Scroll once per deep link — don't yank the user back to the card
  // if they later clear the filter and browse the full list.
  const deepLinkScrolledRef = useRef(null);
  useLayoutEffect(() => {
    if (!deepLinkId || deepLinkScrolledRef.current === deepLinkId) return;
    const el = document.getElementById(`uni-${deepLinkId}`);
    if (!el) return;
    const firstLanding = deepLinkScrolledRef.current === null && arrivedViaDeepLink;
    el.scrollIntoView({
      behavior:
        firstLanding ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      block: "start",
    });
    deepLinkScrolledRef.current = deepLinkId;
  }, [deepLinkId, visibleCount, debouncedSearch, arrivedViaDeepLink]);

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

  // No voting or user comments: both were localStorage-only (visible
  // to the poster alone, not real tallies), so they were removed in
  // Dec 2026 rather than pretending to be global. Pre-written editorial
  // roasts in the data files are still shown in each card's Receipts,
  // labelled as editorial content.

  // Debounced search (old bug: every keystroke re-filtered 191 cards).
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 150);
    return () => clearTimeout(id);
  }, [search]);

  const changeSearch = useCallback((value) => {
    setSearch(value);
    setVisibleCount(15);
  }, []);
  const changeSort = useCallback((value) => {
    setSortBy(value);
    setVisibleCount(15);
  }, []);
  const changeRegion = useCallback((value) => {
    setRegion(value);
    setVisibleCount(15);
  }, []);

  // Scroll-reveal: IntersectionObserver adds .in to .reveal cards.
  // Fallback reveals anything near the viewport after 900ms so cards
  // can never get stuck invisible if the observer never fires, without
  // pre-revealing the whole list below the fold.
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
      { rootMargin: "0px 0px 240px 0px" },
    );
    els.forEach((el) => io.observe(el));
    const fallback = setTimeout(() => {
      document.querySelectorAll(".reveal:not(.in)").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight + 240) {
          el.classList.add("in");
        }
      });
    }, 350);
    return () => {
      io.disconnect();
      clearTimeout(fallback);
    };
  }, [visibleCount, debouncedSearch, mode, sortBy, region, route]);

  const handleToggleCompare = useCallback((uni) => {
    setCompareIds((prev) => {
      if (prev.includes(uni.id)) return prev.filter((id) => id !== uni.id);
      if (prev.length >= 2) return [prev[1], uni.id]; // oldest drops out
      return [...prev, uni.id];
    });
  }, []);

  // Relevance-ranked search (src/lib/search.js).
  const results = useMemo(() => {
    const q = debouncedSearch.trim();
    const base = localizedUniversities.filter((u) => matchesRegion(u, region));
    if (!q) return base.map((u) => ({ uni: u, score: 0, reason: "", field: "" }));
    return searchUniversities(base, q);
  }, [localizedUniversities, region, debouncedSearch]);

  const communityRankMap = useMemo(() => {
    if (!communityWeights?.median) return null;
    const { ranked } = computeRigged(localizedUniversities, communityWeights.median);
    const m = new Map();
    for (const row of ranked) m.set(row.uni.id, row.rigRank);
    return m;
  }, [localizedUniversities, communityWeights]);

  const activeUniversity = useMemo(() => {
    if (!route.startsWith("university:")) return null;
    const slug = route.slice("university:".length);
    return (
      localizedUniversities.find(
        (u) => String(u.id).toLowerCase().replace(/_/g, "-") === slug,
      ) || null
    );
  }, [route, localizedUniversities]);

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
      if (sortBy === "community" && communityRankMap) {
        return (communityRankMap.get(x.id) ?? 999) - (communityRankMap.get(y.id) ?? 999);
      }
      if (sortBy === "frauds") return x.qsRank - x.realityRank - (y.qsRank - y.realityRank);
      if (sortBy === "snubs") return y.qsRank - y.realityRank - (x.qsRank - x.realityRank);
      return 0;
    });
    return list;
  }, [results, mode, sortBy, debouncedSearch, communityRankMap]);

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
        onChange={(e) => changeSearch(e.target.value)}
        placeholder={t.searchPlaceholder}
        className="w-full rounded-full border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] py-1.5 pl-9 pr-8 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-[var(--red)] focus:outline-none"
      />
      {search && (
        <button
          type="button"
          onClick={() => changeSearch("")}
          aria-label={t.clearSearch}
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
      <CursorFX label={t.cursorCard} />
      {wipe && (
        <div
          className={`mode-wipe to-${wipe.to} ${wipe.phase === "in" ? "wiping-in" : "wiping-out"}`}
          aria-hidden="true"
        >
          <span className="wipe-word">
            {wipe.to === "delusion" ? `† ${t.modeDelusion}` : `§ ${t.modeReality}`}
          </span>
        </div>
      )}
      <SatireTicker isReality={isReality} lang={lang} />

      {/* Top strip */}
      <div className="border-b-[3px] border-[var(--line)] bg-[var(--paper-2)]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-[13px] font-bold sm:px-6 lg:px-10">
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
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-3 lg:px-10">
          <a
            href="/"
            onClick={(e) => {
              if (!isPlainClick(e)) return;
              e.preventDefault();
              changeSearch("");
              changeRegion("All");
              changeSort("rank");
              navigate("/");
            }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left sm:flex-initial"
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[2.5px] border-[var(--line)] text-sm font-black tracking-tighter shadow-[3px_3px_0_var(--line)] sm:h-10 sm:w-10 sm:text-base ${
                isReality ? "bg-[var(--red)] text-white" : "bg-[var(--ink)] text-[var(--paper)]"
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
              <div className="break-words text-[11px] font-medium text-[var(--ink-soft)]">
                {t.headerSubtitle(UNIVERSITIES.length)}
              </div>
            </div>
          </a>

          <div className="hidden max-w-md flex-1 md:block">{searchInput("search-desktop", "")}</div>

          <div
            className="flex shrink-0 items-center rounded-full border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] p-0.5 sm:order-2"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded-full px-2.5 py-1 text-[11px] font-black transition ${
                lang === "en"
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("zh")}
              aria-pressed={lang === "zh"}
              className={`rounded-full px-2.5 py-1 text-[11px] font-black transition ${
                lang === "zh"
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              {lang === "zh" ? "中文" : "ZH"}
            </button>
          </div>

          <div
            className="flex w-full items-center rounded-full border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] p-1 sm:order-3 sm:w-auto"
            role="group"
            aria-label="Ranking mode"
          >
            <button
              type="button"
              onClick={() => switchMode("delusion")}
              aria-pressed={!isReality}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-black transition-all sm:flex-initial sm:px-3 ${
                !isReality ? "bg-[var(--red)] text-white shadow" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              <span aria-hidden="true">†</span>
              <span>{t.modeDelusion}</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode("reality")}
              aria-pressed={isReality}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-black transition-all sm:flex-initial sm:px-3 ${
                isReality ? "bg-[var(--red)] text-white shadow" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
              }`}
            >
              <span aria-hidden="true">§</span>
              <span>{t.modeReality}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {route === "about" || route === "methodology" || route === "privacy" ? (
          <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6 lg:px-10">
            {route === "about" ? (
              <AboutPage lang={lang} onNavigate={navigate} />
            ) : route === "methodology" ? (
              <MethodologyPage lang={lang} onNavigate={navigate} />
            ) : (
              <PrivacyPage lang={lang} onNavigate={navigate} />
            )}
          </div>
        ) : route === "admin" ? (
          <AdminPage universities={localizedUniversities} lang={lang} onNavigate={navigate} />
        ) : activeUniversity ? (
          <UniversityPage
            uni={activeUniversity}
            universities={localizedUniversities}
            lang={lang}
            communityRank={communityRankMap?.get(activeUniversity.id) ?? null}
            communityVoteCount={communityWeights?.count || 0}
            onNavigate={navigate}
            onOpenUniversity={handleOpenUniversity}
          />
        ) : (
          <>
            <Hero
              universities={localizedUniversities}
              mode={mode}
              lang={lang}
              onSwitchMode={switchMode}
              prePopped={arrivedViaDeepLink}
            />
            <ActOne universities={localizedUniversities} lang={lang} />
            <HallOfShame universities={localizedUniversities} lang={lang} />

            <div className="mx-auto max-w-[1400px] space-y-14 px-4 py-12 sm:px-6 lg:px-10">
              <ScatterChart
                universities={localizedUniversities}
                lang={lang}
                onOpenUniversity={handleOpenUniversity}
              />
              <RigSimulator
                universities={localizedUniversities}
                lang={lang}
                communityWeights={communityWeights}
                onCommunityWeightsUpdated={setCommunityWeights}
                onOpenUniversity={handleOpenUniversity}
              />
              <SchoolDuel
                universities={localizedUniversities}
                lang={lang}
                duelData={duelData}
                onDuelUpdated={handleDuelUpdated}
                onOpenUniversity={handleOpenUniversity}
              />
              <PayToRankBanner lang={lang} />

              <section id="ranking" className="scroll-mt-36">
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <span className="sec-stamp" aria-hidden="true">
                    06
                  </span>
                  <h2 className="font-display min-w-0 break-words text-[clamp(26px,7vw,54px)] leading-tight">
                    {debouncedSearch
                      ? t.searchResultsTitle(filteredAndSorted.length)
                      : t.sectionTitle}
                  </h2>
                </div>

                <div className="mt-5 md:hidden">{searchInput("search-mobile", "")}</div>

                <div className="paper-card-sm mt-4 flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sort order">
                    {[
                      { id: "rank", label: isReality ? t.sortRankReality : t.sortRankDelusion, icon: Trophy },
                      ...(communityRankMap
                        ? [
                            {
                              id: "community",
                              label:
                                lang === "zh"
                                  ? `社群版排名 (${communityWeights.count})`
                                  : `Community Rank (${communityWeights.count})`,
                              icon: Users,
                            },
                          ]
                        : []),
                      { id: "frauds", label: t.sortFrauds, icon: TrendingDown },
                      { id: "snubs", label: t.sortSnubs, icon: TrendingUp },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const active = sortBy === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => changeSort(tab.id)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-black transition ${
                            active
                              ? "border-[var(--line)] bg-[var(--ink)] text-[var(--paper)]"
                              : "border-[var(--line-soft)] bg-[var(--paper-2)] text-[var(--ink-soft)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Region filter">
                    {REGIONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => changeRegion(r)}
                        aria-pressed={region === r}
                        className={`max-w-full whitespace-normal break-words rounded-full border-2 px-3 py-1 text-center text-xs font-bold transition ${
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

                {(debouncedSearch || region !== "All") && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border-[2.5px] border-[var(--line)] bg-[var(--paper-2)] px-4 py-2 text-xs">
                    <span className="min-w-0 break-words">
                      {t.filterBanner(
                        filteredAndSorted.length,
                        region !== "All" ? t.regions[region] || region : "",
                        debouncedSearch,
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        changeSearch("");
                        changeRegion("All");
                      }}
                      className="shrink-0 font-black text-[var(--red-deep)] hover:underline"
                    >
                      {t.resetFilters}
                    </button>
                  </div>
                )}

                <div className="mt-6 space-y-5" aria-live="polite">
                  {filteredAndSorted.length === 0 ? (
                    <div className="paper-card p-10 text-center">
                      <p className="mb-1 text-base font-black">{t.emptyTitle}</p>
                      <p className="text-sm text-[var(--ink-soft)]">
                        {debouncedSearch ? t.emptySearch(debouncedSearch) : t.emptyPlain}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          changeSearch("");
                          changeRegion("All");
                        }}
                        className="btn-hard mt-4"
                      >
                        {t.resetFilters}
                      </button>
                    </div>
                  ) : (
                    visibleResults.map(({ uni, reason, field }, i) => (
                      <AuditCard
                        key={uni.id}
                        uni={uni}
                        mode={mode}
                        lang={lang}
                        compareSelected={compareIds.includes(uni.id)}
                        onToggleCompare={handleToggleCompare}
                        onOpenUniversity={handleOpenUniversity}
                        communityRank={communityRankMap?.get(uni.id) ?? null}
                        matchReason={reason}
                        matchField={field}
                        query={debouncedSearch}
                        index={i}
                        maxAbsDelta={MAX_ABS_DELTA}
                      />
                    ))
                  )}
                </div>

                {remaining > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-8">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + 25)}
                      className="btn-hard btn-red"
                    >
                      {t.loadMore(remaining)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleCount(filteredAndSorted.length)}
                      className="btn-hard"
                    >
                      {t.showAll(filteredAndSorted.length)}
                    </button>
                  </div>
                )}
              </section>
            </div>

            <FooterGame universities={localizedUniversities} lang={lang} />
          </>
        )}
      </main>

      <footer className="border-t-[3px] border-[var(--line)] px-4 pb-28 pt-8 text-center text-xs text-[var(--ink-soft)] sm:pb-8">
        <p className="font-semibold text-[var(--ink)]">{t.footerDisclaimer}</p>
        <p className="mt-1">{t.footerSub}</p>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-bold">
          {INFO_ROUTES.map((r) => (
            <a
              key={r}
              href={`/${r}`}
              onClick={(e) => {
                if (!isPlainClick(e)) return;
                e.preventDefault();
                navigate(`/${r}`);
              }}
              className="text-[var(--red-deep)] underline underline-offset-4"
            >
              {t.footerLinks[r]}
            </a>
          ))}
          <a href="/sitemap.xml" className="text-[var(--red-deep)] underline underline-offset-4">{t.footerLinks.sitemap}</a>
          <a href="https://github.com/lingzidi/qs-wtf" target="_blank" rel="noreferrer" className="text-[var(--red-deep)] underline underline-offset-4">GitHub</a>
        </p>
        <p className="mt-2">{t.footerMeta}</p>
        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px]">
          <Scale className="h-3 w-3" />
          <span>{t.compareHint}</span>
        </div>
      </footer>

      <TravelStamp lang={lang} lifted={compareIds.length > 0} />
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
    </div>
  );
}
