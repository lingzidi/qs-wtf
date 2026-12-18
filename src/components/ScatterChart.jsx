import { memo, useMemo, useRef, useState } from "react";
import { universityPath, isPlainClick } from "../lib/links";

// Region in the data files is coarse ("UK" and "Australia" are their own
// buckets). Map to the four display regions; country stays as recorded.
const REGION_OF = (u) => {
  if (u.region === "UK" || u.region === "Europe") return "Europe";
  if (u.region === "Australia") return "Oceania";
  return u.region; // Asia | North America
};

const REGIONS = ["All", "Asia", "Europe", "North America", "Oceania"];
const REGION_ZH = { All: "全部", Asia: "亞洲", Europe: "歐洲", "North America": "北美", Oceania: "大洋洲" };
const COUNTRY_ZH = {
  "Hong Kong": "香港", UK: "英國", USA: "美國", Australia: "澳洲", China: "中國內地",
  Canada: "加拿大", Japan: "日本", Germany: "德國", "South Korea": "南韓", Netherlands: "荷蘭",
  Switzerland: "瑞士", Sweden: "瑞典", Malaysia: "馬來西亞", Italy: "意大利", France: "法國",
  Spain: "西班牙", "Saudi Arabia": "沙特", India: "印度", Denmark: "丹麥", Austria: "奧地利",
  Taiwan: "台灣", Singapore: "新加坡", Ireland: "愛爾蘭", Finland: "芬蘭", Belgium: "比利時",
  Qatar: "卡塔爾", Norway: "挪威", "New Zealand": "新西蘭", Kazakhstan: "哈薩克",
};
const QUICK_COUNTRIES = ["Hong Kong", "UK", "USA", "Australia", "China"];

const W = 820, H = 580, PAD = { l: 56, r: 24, t: 28, b: 52 };
const MAX = 200;
const x = (rank) => PAD.l + ((rank - 1) / (MAX - 1)) * (W - PAD.l - PAD.r);
const y = (rank) => PAD.t + ((rank - 1) / (MAX - 1)) * (H - PAD.t - PAD.b);

function ScatterChart({ universities, lang = "en", onOpenUniversity }) {
  const zh = lang === "zh";
  const [region, setRegion] = useState("All");
  const [country, setCountry] = useState("All");
  const [active, setActive] = useState(null);
  const touchShown = useRef(null); // id shown by a touch tap; second tap opens

  const countries = useMemo(() => {
    const counts = new Map();
    for (const u of universities) counts.set(u.country, (counts.get(u.country) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [universities]);

  const shown = useMemo(
    () =>
      universities.filter(
        (u) =>
          (region === "All" || REGION_OF(u) === region) &&
          (country === "All" || u.country === country),
      ),
    [universities, region, country],
  );

  const pickRegion = (r) => { setRegion(r); setCountry("All"); setActive(null); };
  const pickCountry = (c) => { setCountry(c); setRegion("All"); setActive(null); };

  const chip = (on) =>
    `min-h-[40px] rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
      on
        ? "border-[#b91c1c] bg-[#b91c1c] text-[#fff7e6]"
        : "border-[#1c1917]/30 bg-transparent text-[#1c1917] hover:border-[#b91c1c]"
    }`;

  const delta = active ? active.qsRank - active.realityRank : 0;

  return (
    <section id="chart" className="scroll-mt-36" aria-label={zh ? "互動散點圖" : "Interactive scatter chart"}>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <span className="sec-stamp" aria-hidden="true">03</span>
        <h2 className="font-display min-w-0 break-words text-[clamp(26px,7vw,54px)] leading-tight">
          {zh ? "一張圖睇晒 191 間" : "All 191 schools, one chart"}
        </h2>
      </div>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[#44403c]">
        {zh
          ? "橫軸 QS 排名，縱軸 Reality Rank。對角線以上係 QS 低估咗嘅學校，以下係高估。撳一點睇詳情，再撳入學校頁。"
          : "QS rank across, Reality Rank down. Above the diagonal, QS underrates the school; below it, QS overrates it. Tap a point for detail, tap again to open its page."}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label={zh ? "地區篩選" : "Region filter"}>
        {REGIONS.map((r) => (
          <button key={r} type="button" className={chip(region === r && country === "All")} onClick={() => pickRegion(r)}>
            {zh ? REGION_ZH[r] : r}
          </button>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-[#1c1917]/20 sm:block" aria-hidden="true" />
        {QUICK_COUNTRIES.map((c) => (
          <button key={c} type="button" className={chip(country === c)} onClick={() => pickCountry(country === c ? "All" : c)}>
            {zh ? COUNTRY_ZH[c] : c}
          </button>
        ))}
        <select
          aria-label={zh ? "選擇國家" : "Choose a country"}
          className="min-h-[40px] rounded-full border border-[#1c1917]/30 bg-transparent px-3 text-sm font-semibold text-[#1c1917]"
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
        <span className="ml-1 text-sm font-semibold text-[#b91c1c]" aria-live="polite">
          {shown.length} / {universities.length} {zh ? "間" : "schools"}
        </span>
      </div>

      <div className="paper-card-sm relative mt-3 p-2 sm:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img"
          aria-label={zh ? `散點圖，顯示 ${shown.length} 間學校` : `Scatter chart showing ${shown.length} schools`}>
          {[1, 50, 100, 150, 200].map((r) => (
            <g key={r} fontSize="13" fill="#57534e">
              <line x1={x(r)} y1={PAD.t} x2={x(r)} y2={H - PAD.b} stroke="#1c1917" strokeOpacity="0.08" />
              <line x1={PAD.l} y1={y(r)} x2={W - PAD.r} y2={y(r)} stroke="#1c1917" strokeOpacity="0.08" />
              <text x={x(r)} y={H - PAD.b + 22} textAnchor="middle">{r}</text>
              <text x={PAD.l - 10} y={y(r) + 4} textAnchor="end">{r}</text>
            </g>
          ))}
          <line x1={x(1)} y1={y(1)} x2={x(200)} y2={y(200)} stroke="#1c1917" strokeWidth="1.5" strokeDasharray="6 5" strokeOpacity="0.55" />
          <text x={x(118)} y={y(88)} fontSize="15" fontWeight="700" fill="#166534" transform={`rotate(0)`}>
            {zh ? "QS 低估" : "QS underrates"}
          </text>
          <text x={x(58)} y={y(150)} fontSize="15" fontWeight="700" fill="#b91c1c">
            {zh ? "QS 高估" : "QS overrates"}
          </text>
          <text x={(W + PAD.l) / 2} y={H - 8} textAnchor="middle" fontSize="14" fontWeight="700" fill="#1c1917">
            {zh ? "QS 2025 排名 →" : "QS 2025 rank →"}
          </text>
          <text x={18} y={H / 2} textAnchor="middle" fontSize="14" fontWeight="700" fill="#1c1917" transform={`rotate(-90 18 ${H / 2})`}>
            {zh ? "Reality Rank →" : "Reality Rank →"}
          </text>
          {shown.map((u) => {
            const d = u.qsRank - u.realityRank;
            const isActive = active?.id === u.id;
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
                    // The tap that just revealed the tooltip: stay put.
                    // Clear after this click so the next tap opens the page.
                    touchShown.current = null;
                    setActive(u);
                    return;
                  }
                  if (active?.id === u.id && onOpenUniversity) onOpenUniversity(u);
                  else setActive(u);
                }}
              >
                <circle cx={x(u.qsRank)} cy={y(u.realityRank)} r={isActive ? 11 : 7}
                  fill={d > 0 ? "#166534" : d < 0 ? "#b91c1c" : "#1c1917"}
                  fillOpacity={isActive ? 1 : 0.72} stroke="#fff7e6" strokeWidth={isActive ? 2.5 : 1.2} />
              </a>
            );
          })}
        </svg>

        {active && (
          <div
            className="pointer-events-none absolute z-10 max-w-[260px] rounded-lg border border-[#1c1917]/25 bg-[#fffdf5] px-3 py-2 shadow-md"
            style={{
              left: `${Math.min(72, Math.max(2, (x(active.qsRank) / W) * 100))}%`,
              top: `${Math.max(2, (y(active.realityRank) / H) * 100 - 4)}%`,
            }}
          >
            <p className="text-sm font-bold leading-snug text-[#1c1917]">{active.name}</p>
            <p className="mt-0.5 text-[13px] text-[#44403c]">
              {zh ? COUNTRY_ZH[active.country] || active.country : active.country} · QS #{active.qsRank} → Reality #{active.realityRank}
              {" · "}
              <span className={delta > 0 ? "font-bold text-[#166534]" : delta < 0 ? "font-bold text-[#b91c1c]" : "font-bold"}>
                {delta > 0 ? `+${delta}` : delta}
              </span>
            </p>
          </div>
        )}
      </div>
      <p className="mt-2 text-[13px] text-[#57534e]">
        {zh
          ? "綠點：Reality 排名好過 QS；紅點：差過 QS。Reality Rank 係編輯意見，唔係公式。"
          : "Green: Reality ranks it above QS. Red: below QS. Reality Rank is editorial opinion, not a formula."}
      </p>
    </section>
  );
}

export default memo(ScatterChart);
