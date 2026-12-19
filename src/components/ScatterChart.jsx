import { memo, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { universityPath, isPlainClick } from "../lib/links";
import { getSensitivityMap } from "../lib/rig";

// Region in the data files is coarse ("UK" and "Australia" are their own
// buckets). Map to five display regions; country stays as recorded.
const REGION_OF = (u) => {
  if (u.region === "UK" || u.region === "Europe") return "Europe";
  if (u.region === "Australia") return "Oceania";
  return u.region; // Asia | North America | Latin America
};

const REGIONS = ["All", "Asia", "Europe", "North America", "Oceania", "Latin America", "Africa"];
const REGION_ZH = {
  All: "全部",
  Asia: "亞洲",
  Europe: "歐洲",
  "North America": "北美",
  Oceania: "大洋洲",
  "Latin America": "拉丁美洲",
  Africa: "非洲",
};
const COUNTRY_ZH = {
  "Hong Kong": "香港", UK: "英國", USA: "美國", Australia: "澳洲", China: "中國內地",
  Canada: "加拿大", Japan: "日本", Germany: "德國", "South Korea": "南韓", Netherlands: "荷蘭",
  Switzerland: "瑞士", Sweden: "瑞典", Malaysia: "馬來西亞", Italy: "意大利", France: "法國",
  Spain: "西班牙", "Saudi Arabia": "沙特", India: "印度", Denmark: "丹麥", Austria: "奧地利",
  Taiwan: "台灣", Singapore: "新加坡", Ireland: "愛爾蘭", Finland: "芬蘭", Belgium: "比利時",
  Qatar: "卡塔爾", Norway: "挪威", "New Zealand": "新西蘭", Kazakhstan: "哈薩克",
  Argentina: "阿根廷", Brazil: "巴西", Chile: "智利", Mexico: "墨西哥", Colombia: "哥倫比亞",
  "South Africa": "南非",
};
const QUICK_COUNTRIES = ["Hong Kong", "UK", "USA", "Australia", "China"];

const W = 820, H = 580, PAD = { l: 58, r: 24, t: 28, b: 54 };

function ScatterChart({ universities, lang = "en", onOpenUniversity }) {
  const zh = lang === "zh";
  const [region, setRegion] = useState("All");
  const [country, setCountry] = useState("All");
  const [query, setQuery] = useState("");
  const [showWhiskers, setShowWhiskers] = useState(true);
  const [withinCountry, setWithinCountry] = useState(false);
  const [active, setActive] = useState(null);
  const touchShown = useRef(null); // id shown by a touch tap; second tap opens

  const sensitivityMap = useMemo(() => getSensitivityMap(universities), [universities]);

  const countries = useMemo(() => {
    const counts = new Map();
    for (const u of universities) counts.set(u.country, (counts.get(u.country) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [universities]);

  // Precompute within-country ranks (1..N inside each country) and within-country
  // percentiles (0..100) to eliminate cross-country labor-market bias when toggled.
  const localRankMap = useMemo(() => {
    const byCountry = new Map();
    for (const u of universities) {
      if (!byCountry.has(u.country)) byCountry.set(u.country, []);
      byCountry.get(u.country).push(u);
    }
    const map = new Map();
    for (const list of byCountry.values()) {
      const byQs = [...list].sort((a, b) => a.qsRank - b.qsRank || a.realityRank - b.realityRank);
      const byReal = [...list].sort((a, b) => a.realityRank - b.realityRank);
      const n = list.length;
      const qsPos = new Map(byQs.map((u, i) => [u.id, i + 1]));
      const realPos = new Map(byReal.map((u, i) => [u.id, i + 1]));
      for (const u of list) {
        const lq = qsPos.get(u.id);
        const lr = realPos.get(u.id);
        map.set(u.id, {
          n,
          localQs: lq,
          localReality: lr,
          qsPct: n === 1 ? 50 : Math.round(((lq - 1) / (n - 1)) * 99) + 1,
          realityPct: n === 1 ? 50 : Math.round(((lr - 1) / (n - 1)) * 99) + 1,
        });
      }
    }
    return map;
  }, [universities]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return universities.filter((u) => {
      if (region !== "All" && REGION_OF(u) !== region) return false;
      if (country !== "All" && u.country !== country) return false;
      if (q) {
        const hay = `${u.name} ${u.shortName} ${u.id} ${u.country}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [universities, region, country, query]);

  // Axis scaling:
  // - Global mode: 1..200
  // - Within-Country + single country selected: 1..N (exact local ranks!)
  // - Within-Country + All/Region: 1..100 (within-country percentile)
  const singleCountryLocal = withinCountry && country !== "All" && shown.length > 1;
  const maxAxis = singleCountryLocal ? shown.length : withinCountry ? 100 : 200;
  const xPos = (val) => PAD.l + ((val - 1) / Math.max(1, maxAxis - 1)) * (W - PAD.l - PAD.r);
  const yPos = (val) => PAD.t + ((val - 1) / Math.max(1, maxAxis - 1)) * (H - PAD.t - PAD.b);

  const ticks = useMemo(() => {
    if (singleCountryLocal) {
      if (maxAxis <= 8) return Array.from({ length: maxAxis }, (_, i) => i + 1);
      const step = Math.max(1, Math.round(maxAxis / 4));
      const set = new Set([1, step, step * 2, step * 3, maxAxis].filter((v) => v <= maxAxis));
      return [...set].sort((a, b) => a - b);
    }
    return withinCountry ? [1, 25, 50, 75, 100] : [1, 50, 100, 150, 200];
  }, [singleCountryLocal, withinCountry, maxAxis]);

  const coordsOf = (u) => {
    if (!withinCountry) {
      return { xv: u.qsRank, yv: u.realityRank, delta: u.qsRank - u.realityRank };
    }
    const loc = localRankMap.get(u.id);
    if (singleCountryLocal) {
      return {
        xv: loc.localQs,
        yv: loc.localReality,
        delta: loc.localQs - loc.localReality,
      };
    }
    return {
      xv: loc.qsPct,
      yv: loc.realityPct,
      delta: loc.qsPct - loc.realityPct,
    };
  };

  const pickRegion = (r) => { setRegion(r); setCountry("All"); setActive(null); };
  const pickCountry = (c) => { setCountry(c); setRegion("All"); setActive(null); };

  const chip = (on) =>
    `min-h-[38px] rounded-full border-2 px-3 py-1 text-xs font-bold transition-colors ${
      on
        ? "border-[var(--red)] bg-[var(--red)] text-white"
        : "border-[var(--line-soft)] bg-[var(--paper-2)] text-[var(--ink)] hover:border-[var(--red)]"
    }`;

  const activeCoords = active ? coordsOf(active) : null;
  const activeSens = active ? sensitivityMap.get(active.id) : null;
  const activeLocal = active ? localRankMap.get(active.id) : null;

  return (
    <section id="chart" className="scroll-mt-28" aria-label={zh ? "互動散點圖" : "Interactive scatter chart"}>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <span className="sec-stamp" aria-hidden="true">03</span>
        <h2 className="font-display min-w-0 break-words text-[clamp(26px,7vw,54px)] leading-tight">
          {zh ? `一張圖睇晒 ${universities.length} 間` : `All ${universities.length} schools, one chart`}
        </h2>
      </div>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[var(--ink-soft)]">
        {zh
          ? "橫軸 QS 排名，縱軸 Reality Rank（編輯 ROI 與研究視角）。對角線以上係 QS 低估，以下係高估。可開啟「權重波幅」睇穩定度，或切去「同國排名」剔除跨國薪金偏差。"
          : "QS rank across, Editorial Reality Rank (ROI & research lens) down. Above the diagonal = QS underrates; below = QS overrates. Toggle sensitivity whiskers to see weight stability, or Within-Country to remove cross-country wage bias."}
      </p>

      {/* Instant search + mode toggles */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(null);
            }}
            placeholder={zh ? "圖上搵學校… 試 UBA / HKU / UQ" : "Find a school on chart… e.g. UBA / UQ"}
            aria-label={zh ? "在散點圖搜尋學校" : "Search school on scatter chart"}
            className="w-full rounded-full border-2 border-[var(--line)] bg-[var(--paper-2)] py-1.5 pl-9 pr-8 text-xs font-bold text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-[var(--red)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={zh ? "清除搜尋" : "Clear search"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowWhiskers((v) => !v)}
          aria-pressed={showWhiskers}
          className={chip(showWhiskers && !withinCountry)}
          disabled={withinCountry}
          title={zh ? "顯示每間學校喺唔同權重配方下嘅排名區間" : "Show rank range across plausible weighting regimes"}
        >
          {zh ? "權重波幅線" : "Sensitivity range"}
        </button>

        <button
          type="button"
          onClick={() => {
            setWithinCountry((v) => !v);
            setActive(null);
          }}
          aria-pressed={withinCountry}
          className={chip(withinCountry)}
          title={zh ? "改用每個國家內部嘅相對名次／百分位，剔除跨國勞動市場偏差" : "Compare schools inside their own country to strip out US/local wage bias"}
        >
          {zh ? "同國排名對比" : "Within-Country mode"}
        </button>
      </div>

      {/* Region & country chips */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={zh ? "地區篩選" : "Region filter"}>
        {REGIONS.map((r) => (
          <button key={r} type="button" className={chip(region === r && country === "All")} onClick={() => pickRegion(r)}>
            {zh ? REGION_ZH[r] : r}
          </button>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-[var(--line-soft)] sm:block" aria-hidden="true" />
        {QUICK_COUNTRIES.map((c) => (
          <button key={c} type="button" className={chip(country === c)} onClick={() => pickCountry(country === c ? "All" : c)}>
            {zh ? COUNTRY_ZH[c] : c}
          </button>
        ))}
        <select
          aria-label={zh ? "選擇國家" : "Choose a country"}
          className="min-h-[38px] rounded-full border-2 border-[var(--line-soft)] bg-[var(--paper-2)] px-3 text-xs font-bold text-[var(--ink)]"
          value={country}
          onChange={(e) => pickCountry(e.target.value)}
        >
          <option value="All">{zh ? "所有國家" : "All countries"}</option>
          {countries.map(([c, n]) => (
            <option key={c} value={c}>
              {(zh ? COUNTRY_ZH[c] || c : c)} ({n})
            </option>
          ))}
        </select>
        <span className="ml-1 font-mono text-xs font-black text-[var(--red)]" aria-live="polite">
          {shown.length} / {universities.length}
        </span>
      </div>

      <div className="paper-card-sm relative mt-3 p-2 sm:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img"
          aria-label={zh ? `散點圖，顯示 ${shown.length} 間學校` : `Scatter chart showing ${shown.length} schools`}>
          {ticks.map((r) => (
            <g key={r} fontSize="13" fill="var(--ink-soft)">
              <line x1={xPos(r)} y1={PAD.t} x2={xPos(r)} y2={H - PAD.b} stroke="var(--ink)" strokeOpacity="0.08" />
              <line x1={PAD.l} y1={yPos(r)} x2={W - PAD.r} y2={yPos(r)} stroke="var(--ink)" strokeOpacity="0.08" />
              <text x={xPos(r)} y={H - PAD.b + 22} textAnchor="middle">
                {withinCountry && !singleCountryLocal ? `${r}%` : r}
              </text>
              <text x={PAD.l - 10} y={yPos(r) + 4} textAnchor="end">
                {withinCountry && !singleCountryLocal ? `${r}%` : r}
              </text>
            </g>
          ))}
          <line x1={xPos(1)} y1={yPos(1)} x2={xPos(maxAxis)} y2={yPos(maxAxis)} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="6 5" strokeOpacity="0.5" />
          <text x={xPos(maxAxis * 0.6)} y={yPos(maxAxis * 0.42)} fontSize="14" fontWeight="700" fill="var(--green)">
            {zh ? "QS 低估" : "QS underrates"}
          </text>
          <text x={xPos(maxAxis * 0.25)} y={yPos(maxAxis * 0.78)} fontSize="14" fontWeight="700" fill="var(--red)">
            {zh ? "QS 高估" : "QS overrates"}
          </text>
          <text x={(W + PAD.l) / 2} y={H - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">
            {singleCountryLocal
              ? zh
                ? `${COUNTRY_ZH[country] || country} 國內 QS 排名 →`
                : `QS Rank within ${country} →`
              : withinCountry
                ? zh
                  ? "所屬國家內 QS 百分位（1% = 國內最強）→"
                  : "Within-Country QS Percentile (1% = top in country) →"
                : zh
                  ? "QS 2025 排名（截尾 ≤ 200）→"
                  : "QS 2025 rank (truncated ≤ 200) →"}
          </text>
          <text x={18} y={H / 2} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)" transform={`rotate(-90 18 ${H / 2})`}>
            {singleCountryLocal
              ? zh
                ? `${COUNTRY_ZH[country] || country} 國內 Reality 排名 →`
                : `Reality Rank within ${country} →`
              : withinCountry
                ? zh
                  ? "所屬國家內 Reality 百分位 →"
                  : "Within-Country Reality Percentile →"
                : zh
                  ? "Reality Rank →"
                  : "Reality Rank →"}
          </text>

          {/* Sensitivity range whiskers (global mode) */}
          {showWhiskers && !withinCountry && shown.map((u) => {
            const sens = sensitivityMap.get(u.id);
            if (!sens) return null;
            const isActive = active?.id === u.id;
            const cx = xPos(u.qsRank);
            const y1 = yPos(sens.minRank);
            const y2 = yPos(sens.maxRank);
            return (
              <g key={`w-${u.id}`} pointerEvents="none">
                <line
                  x1={cx}
                  y1={y1}
                  x2={cx}
                  y2={y2}
                  stroke={isActive ? "var(--red)" : "var(--ink)"}
                  strokeWidth={isActive ? 2.5 : 1}
                  strokeOpacity={isActive ? 0.9 : shown.length <= 30 ? 0.35 : 0.14}
                />
                {(isActive || shown.length <= 25) && (
                  <>
                    <line x1={cx - 4} y1={y1} x2={cx + 4} y2={y1} stroke={isActive ? "var(--red)" : "var(--ink)"} strokeWidth={isActive ? 2 : 1} strokeOpacity={isActive ? 0.9 : 0.4} />
                    <line x1={cx - 4} y1={y2} x2={cx + 4} y2={y2} stroke={isActive ? "var(--red)" : "var(--ink)"} strokeWidth={isActive ? 2 : 1} strokeOpacity={isActive ? 0.9 : 0.4} />
                  </>
                )}
              </g>
            );
          })}

          {shown.map((u) => {
            const c = coordsOf(u);
            const isActive = active?.id === u.id;
            const cx = xPos(c.xv);
            const cy = yPos(c.yv);
            return (
              <a
                key={u.id}
                href={universityPath(u)}
                aria-label={`${u.name}, QS ${u.qsRank}, Reality ${u.realityRank}`}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(u); }}
                onPointerDown={(e) => {
                  if (e.pointerType === "touch" && active?.id !== u.id) {
                    setActive(u);
                    touchShown.current = u.id;
                  }
                }}
                onFocus={() => setActive(u)}
                onClick={(e) => {
                  if (!isPlainClick(e)) return;
                  e.preventDefault();
                  if (touchShown.current === u.id) {
                    touchShown.current = null;
                    setActive(u);
                    return;
                  }
                  if (active?.id === u.id && onOpenUniversity) onOpenUniversity(u);
                  else setActive(u);
                }}
              >
                <circle cx={cx} cy={cy} r={isActive ? 11 : shown.length <= 15 ? 8.5 : 6.5}
                  fill={c.delta > 0 ? "var(--green)" : c.delta < 0 ? "var(--red)" : "var(--ink)"}
                  fillOpacity={isActive ? 1 : 0.78} stroke="var(--paper-2)" strokeWidth={isActive ? 2.5 : 1.2} />
                {(shown.length <= 12 || isActive) && (
                  <text
                    x={cx + 11}
                    y={cy + 4}
                    fontSize="11"
                    fontWeight="800"
                    fill="var(--ink)"
                    pointerEvents="none"
                  >
                    {u.shortName}
                  </text>
                )}
              </a>
            );
          })}
        </svg>

        {active && activeCoords && (
          <div
            className="pointer-events-none absolute z-10 max-w-[280px] rounded-lg border-2 border-[var(--line)] bg-[var(--paper-2)] px-3 py-2 text-[var(--ink)] shadow-md"
            style={{
              left: `${Math.min(68, Math.max(2, (xPos(activeCoords.xv) / W) * 100))}%`,
              top: `${Math.max(2, (yPos(activeCoords.yv) / H) * 100 - 4)}%`,
            }}
          >
            <p className="text-sm font-black leading-snug">{active.name}</p>
            <p className="mt-0.5 text-xs text-[var(--ink-soft)]">
              {zh ? COUNTRY_ZH[active.country] || active.country : active.country} · QS #{active.qsRank} → Reality #{active.realityRank}
              {" · "}
              <span className={active.qsRank - active.realityRank > 0 ? "font-black text-[var(--green)]" : active.qsRank - active.realityRank < 0 ? "font-black text-[var(--red)]" : "font-black"}>
                {active.qsRank - active.realityRank > 0 ? `+${active.qsRank - active.realityRank}` : active.qsRank - active.realityRank}
              </span>
            </p>
            {activeSens && (
              <p className="mt-0.5 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                {zh ? "權重波幅：" : "Weight range: "}#{activeSens.minRank}–#{activeSens.maxRank}
              </p>
            )}
            {withinCountry && activeLocal && (
              <p className="mt-0.5 font-mono text-[11px] font-bold text-[var(--ink)]">
                {zh
                  ? `國內排名：QS #${activeLocal.localQs}/${activeLocal.n} → Reality #${activeLocal.localReality}/${activeLocal.n}`
                  : `In-country: QS #${activeLocal.localQs}/${activeLocal.n} → Reality #${activeLocal.localReality}/${activeLocal.n}`}
              </p>
            )}
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-[var(--ink-soft)]">
        {zh
          ? "綠點：Reality 排名好過 QS；紅點：差過 QS；垂直幼線：唔同權重配方下嘅排名波幅。註：樣本受 QS ≤ 200 截尾限制，名次為序數刻度。"
          : "Green: Reality ranks above QS. Red: below QS. Vertical whiskers: plausible-weight sensitivity range. Note: sample is right-truncated to QS ≤ 200; ranks are ordinal."}
      </p>
    </section>
  );
}

export default memo(ScatterChart);
