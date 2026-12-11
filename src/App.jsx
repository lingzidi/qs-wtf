import { useState, useMemo, useEffect } from "react";
import {
  Search,
  Trophy,
  Flame,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Skull,
  X,
  ShieldAlert,
} from "lucide-react";
import { UNIVERSITIES } from "./data/universities";
import SatireTicker from "./components/SatireTicker";
import RigSliders from "./components/RigSliders";
import AuditCard from "./components/AuditCard";
import CursorFX from "./components/CursorFX";
import PayToRankBanner from "./components/PayToRankBanner";

const REGIONS = ["All", "North America", "UK", "Asia", "Australia", "Europe"];

const HALL_OF_SHAME = [
  {
    badge: "🏆 GOLD MEDAL IN METRIC GAMING",
    school: "UniMelb",
    stat: "QS #13 → Reality #52 (-39)",
    quip: "Ranked above Princeton, Yale & CMU via 100% Sustainability PDFs.",
    color: "border-rose-500/40 bg-rose-950/20 text-rose-300",
    search: "UniMelb",
  },
  {
    badge: "🤡 MOST CRIMINAL SNUB",
    school: "Georgia Tech",
    stat: "QS #114 → Reality #17 (+97)",
    quip: "Feeds half of Silicon Valley; QS thinks it's worse than Nottingham.",
    color: "border-emerald-500/40 bg-emerald-950/20 text-emerald-300",
    search: "Georgia Tech",
  },
  {
    badge: "💸 CASH-COW INDUSTRIAL COMPLEX",
    school: "USYD",
    stat: "QS #18 → Reality #58 (-40)",
    quip: "Pay $55k/yr for sandstone Instagrams and 90% intl group projects.",
    color: "border-amber-500/40 bg-amber-950/20 text-amber-300",
    search: "USYD",
  },
  {
    badge: "🏰 MOLDY STUDIO #2",
    school: "Imperial",
    stat: "QS #2 → Reality #11 (-9)",
    quip: "Above Stanford & Harvard in QS; #1 in £1,800/mo South Ken closets.",
    color: "border-purple-500/40 bg-purple-950/20 text-purple-300",
    search: "Imperial",
  },
];

export default function App() {
  const [mode, setMode] = useState("reality"); // "reality" | "delusion"
  const [sortBy, setSortBy] = useState("rank"); // "rank" | "hot" | "frauds" | "snubs"
  const [region, setRegion] = useState("All");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(15);

  const [reactions, setReactions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("qswtf_reactions") || "{}");
    } catch {
      return {};
    }
  });

  const [userComments, setUserComments] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("qswtf_comments") || "{}");
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem("qswtf_reactions", JSON.stringify(reactions));
  }, [reactions]);

  useEffect(() => {
    localStorage.setItem("qswtf_comments", JSON.stringify(userComments));
  }, [userComments]);

  useEffect(() => {
    setVisibleCount(15);
  }, [mode, sortBy, region, search]);

  const handleReact = (id, val) => {
    setReactions((prev) => ({ ...prev, [id]: val }));
  };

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

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = UNIVERSITIES.filter((u) => {
      if (region !== "All" && u.region !== region) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.shortName.toLowerCase().includes(q) ||
        u.country.toLowerCase().includes(q) ||
        u.reality.headline.toLowerCase().includes(q) ||
        u.reality.roast.toLowerCase().includes(q) ||
        u.delusion.headline.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === "rank") {
        return mode === "reality"
          ? a.realityRank - b.realityRank
          : a.delusionRank - b.delusionRank;
      }
      if (sortBy === "hot") {
        return b.karma - a.karma;
      }
      if (sortBy === "frauds") {
        return (a.qsRank - a.realityRank) - (b.qsRank - b.realityRank);
      }
      if (sortBy === "snubs") {
        return (b.qsRank - b.realityRank) - (a.qsRank - a.realityRank);
      }
      return 0;
    });

    return list;
  }, [mode, sortBy, region, search]);

  const isReality = mode === "reality";
  const visibleUniversities = filteredAndSorted.slice(0, visibleCount);
  const remaining = filteredAndSorted.length - visibleUniversities.length;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isReality
          ? "mode-reality bg-[#09090B] text-zinc-100"
          : "mode-delusion bg-[#0F071E] text-purple-50"
      }`}
    >
      {/* Mode-specific Cursor FX */}
      <CursorFX mode={mode} />

      {/* Scrolling Satire Ticker */}
      <SatireTicker isReality={isReality} />

      {/* Top Satirical Brand Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
          <button
            onClick={() => {
              setSearch("");
              setRegion("All");
              setSortBy("rank");
            }}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg font-black tracking-tighter shadow-lg ${
                isReality
                  ? "bg-yellow-400 text-black"
                  : "bg-gradient-to-br from-amber-300 via-yellow-400 to-purple-600 text-black"
              }`}
            >
              QS?
            </div>
            <div>
              <div className="flex items-center gap-2 text-lg font-black tracking-tight text-white">
                <span>QS.WTF</span>
                <span
                  className={`hidden rounded px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider sm:inline ${
                    isReality
                      ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      : "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                  }`}
                >
                  {isReality ? "Fraud Audit" : "Questionable Surveys™"}
                </span>
              </div>
              <div className="text-[11px] font-medium text-zinc-400">
                Top {UNIVERSITIES.length} Universities Re-Ranked Without Copium
              </div>
            </div>
          </button>

          {/* Search */}
          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search university, country, or scam..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 pl-9 pr-8 text-sm text-white placeholder-zinc-500 focus:border-yellow-400 focus:outline-none"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center rounded-lg border border-zinc-700 bg-zinc-950 p-1">
            <button
              onClick={() => setMode("delusion")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-black transition-all ${
                !isReality
                  ? "bg-gradient-to-r from-purple-600 to-amber-500 text-white shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Delusion</span>
              <span className="hidden text-[10px] opacity-80 sm:inline">幻覺</span>
            </button>
            <button
              onClick={() => setMode("reality")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-black transition-all ${
                isReality
                  ? "bg-yellow-400 text-black shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              <span>Reality</span>
              <span className="hidden text-[10px] opacity-80 sm:inline">現實</span>
            </button>
          </div>
        </div>
      </header>

      <main className="delusion-stage mx-auto max-w-6xl space-y-5 px-3 py-6 sm:px-4">
        {/* Hero Banner */}
        <section
          className={`relative overflow-hidden rounded-2xl border-2 p-5 sm:p-7 ${
            isReality
              ? "border-zinc-800 bg-gradient-to-br from-[#18181D] via-[#111115] to-[#1A1215]"
              : "border-amber-400/40 bg-gradient-to-br from-[#28124D] via-[#170B2E] to-[#23160A]"
          }`}
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-yellow-400">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>
                  {isReality
                    ? "UNOFFICIAL REALITY AUDIT • ALL 191 TOP-200 SCHOOLS EXPOSED"
                    : "OFFICIAL QS DELUSION MODE™ • SPONSORED BY TUITION WHALES"}
                </span>
              </div>
              <h1 className="mb-2 text-2xl font-black tracking-tight text-white sm:text-4xl">
                {isReality
                  ? "QS World Rankings, Audited & Re-Ranked Without the Bullshit."
                  : "Extreme Delusion Mode: Tsinghua #1 & Peking #2 (Paper Count Supremacy™)"}
              </h1>
              <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                {isReality
                  ? "QS puts Imperial #2 above Stanford, UniMelb #13 above Princeton, and Georgia Tech at #114. We stripped out the HR email vibes, international tuition-whale padding, and ESG PDFs to re-rank the Top 200 by actual ROI, rigor, and job outcomes."
                  : "Pure satire: Tsinghua (#1) and Peking University (#2) sit at the absolute peak of human civilization solely because they print the most papers per year, followed by QS's sustainability PDFs & tuition whales."}
              </p>
            </div>
          </div>

          {/* Hall of Shame Strip */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {HALL_OF_SHAME.map((card) => (
              <button
                key={card.school}
                onClick={() => {
                  setRegion("All");
                  setSearch(card.search);
                }}
                className={`rounded-xl border p-3 text-left transition hover:scale-[1.01] ${card.color}`}
              >
                <div className="mb-1 text-[10px] font-black uppercase tracking-wider opacity-90">
                  {card.badge}
                </div>
                <div className="text-sm font-black text-white">{card.school}</div>
                <div className="mb-1 font-mono text-xs font-bold">{card.stat}</div>
                <p className="text-[11px] leading-snug text-zinc-300">{card.quip}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Interactive Rig-Your-Own-QS Simulator */}
        <RigSliders mode={mode} onSwitchMode={setMode} />

        {/* Pay-to-Rank & Methodology Flaws Exposed */}
        <PayToRankBanner />

        {/* Mobile Search */}
        <div className="relative md:hidden">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search university, country, or scam..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2 pl-9 pr-8 text-sm text-white placeholder-zinc-500 focus:border-yellow-400 focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Sort & Region Controls */}
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-[#111115] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              {
                id: "rank",
                label: isReality ? "Reality Rank" : "QS Rank",
                icon: Trophy,
              },
              { id: "frauds", label: "🚨 Biggest Frauds", icon: TrendingDown },
              { id: "snubs", label: "🐐 Most Robbed", icon: TrendingUp },
              { id: "hot", label: "🔥 Most Roasted", icon: Flame },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = sortBy === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSortBy(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
                    active
                      ? isReality
                        ? "bg-yellow-400 text-black"
                        : "bg-gradient-to-r from-purple-600 to-amber-500 text-white"
                      : "bg-zinc-900 text-zinc-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {REGIONS.map((r) => (
              <button
                key={r}
                onClick={() => setRegion(r)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                  region === r
                    ? "bg-white text-black"
                    : "bg-zinc-900 text-zinc-400 hover:text-white"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Active Filter Banner */}
        {(search || region !== "All") && (
          <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 px-4 py-2 text-xs text-zinc-300">
            <span>
              Auditing <strong>{filteredAndSorted.length}</strong> universities
              {region !== "All" ? ` in ${region}` : ""}
              {search ? ` matching "${search}"` : ""}
            </span>
            <button
              onClick={() => {
                setSearch("");
                setRegion("All");
              }}
              className="font-bold text-yellow-400 hover:underline"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Audit Dossier Feed */}
        <section className="space-y-4">
          {filteredAndSorted.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-[#111115] p-10 text-center">
              <p className="mb-1 text-base font-black text-white">
                No universities found in the audit database.
              </p>
              <p className="text-xs text-zinc-400">
                Either it&apos;s outside the QS Top 200, or it didn&apos;t pay enough for an ESG survey.
              </p>
            </div>
          ) : (
            visibleUniversities.map((uni) => (
              <AuditCard
                key={uni.id}
                uni={uni}
                mode={mode}
                userReaction={reactions[uni.id] || null}
                onReact={handleReact}
                userComments={userComments[uni.id] || []}
                onAddComment={handleAddComment}
              />
            ))
          )}
        </section>

        {/* Pagination */}
        {remaining > 0 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setVisibleCount((c) => c + 25)}
              className="rounded-lg border-2 border-yellow-400/50 bg-zinc-900 px-5 py-2 text-xs font-black text-yellow-300 transition hover:bg-yellow-400 hover:text-black"
            >
              Load 25 More Audits ({remaining} left)
            </button>
            <button
              onClick={() => setVisibleCount(filteredAndSorted.length)}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-400 transition hover:text-white"
            >
              Show All {filteredAndSorted.length}
            </button>
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-zinc-800 py-6 text-center text-xs text-zinc-400">
        <p className="font-semibold text-zinc-300">
          Satire &amp; parody project. Not affiliated with Quacquarelli Symonds (QS).
        </p>
        <p className="mt-1 text-zinc-400">
          QS.WTF — Independent Reality Audit of the QS World University Rankings. No HR interns or sustainability PDFs were harmed.
        </p>
      </footer>
    </div>
  );
}
