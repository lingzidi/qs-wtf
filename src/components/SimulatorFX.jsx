export default function SimulatorFX({ weights, bullshitScore }) {
  const crackLevel =
    weights.vibes >= 55 || bullshitScore >= 76
      ? Math.min(1, Math.max((weights.vibes - 50) / 45, (bullshitScore - 72) / 26))
      : 0;

  const cobwebLevel =
    weights.outcomes <= 25 ? Math.min(1, (26 - weights.outcomes) / 26) : 0;

  const whaleLevel =
    weights.whales >= 50 ? Math.min(1, (weights.whales - 45) / 55) : 0;

  const pdfLevel =
    weights.pdfs >= 50 ? Math.min(1, (weights.pdfs - 45) / 55) : 0;

  if (crackLevel === 0 && cobwebLevel === 0 && whaleLevel === 0 && pdfLevel === 0) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      aria-hidden="true"
    >
      {/* 1. Screen Cracks / Shatter Overlay (High Vibes / High Bullshit) */}
      {crackLevel > 0 && (
        <svg
          className="absolute inset-0 h-full w-full transition-opacity duration-300"
          style={{ opacity: 0.28 + crackLevel * 0.62 }}
          viewBox="0 0 1200 800"
          preserveAspectRatio="none"
        >
          {/* Impact fracture #1 (top-right) */}
          <g stroke="#16130e" strokeWidth="2.4" fill="none" strokeLinecap="round">
            <path d="M980 140 L930 190 L860 215 L780 280 L690 310" />
            <path d="M980 140 L1040 85 L1120 40" />
            <path d="M980 140 L1065 185 L1160 210 L1200 240" />
            <path d="M980 140 L965 250 L995 360 L940 470" />
            <path d="M930 190 L910 275 L845 340" />
            <path d="M860 215 L810 155 L740 120" />
            <path d="M980 140 L915 95 L870 20" />
          </g>
          <g stroke="#ffffff" strokeWidth="1" opacity="0.65" fill="none">
            <path d="M982 141 L932 191 L862 216 L782 281" />
            <path d="M982 141 L1067 186 L1162 211" />
            <path d="M982 141 L967 251 L997 361" />
          </g>

          {/* Impact fracture #2 (bottom-left, appears at higher crackLevel) */}
          {crackLevel > 0.4 && (
            <>
              <g stroke="#16130e" strokeWidth="2.2" fill="none" strokeLinecap="round">
                <path d="M190 620 L260 560 L340 535 L430 475" />
                <path d="M190 620 L110 680 L25 745" />
                <path d="M190 620 L225 705 L280 790" />
                <path d="M190 620 L105 585 L15 540" />
                <path d="M260 560 L295 480 L345 420" />
                <path d="M190 620 L155 510 L180 430" />
              </g>
              <g stroke="#c62828" strokeWidth="1.2" opacity="0.45" fill="none">
                <path d="M191 621 L261 561 L341 536" />
                <path d="M981 141 L931 191 L861 216" />
              </g>
            </>
          )}
        </svg>
      )}

      {/* 2. Cobwebs Overlay (Low Actual Jobs & ROI) */}
      {cobwebLevel > 0 && (
        <>
          {/* Top-left cobweb */}
          <svg
            className="absolute left-0 top-0 h-56 w-56 transition-opacity duration-300 sm:h-72 sm:w-72"
            style={{ opacity: 0.25 + cobwebLevel * 0.65 }}
            viewBox="0 0 240 240"
            fill="none"
          >
            <g stroke="#5b5346" strokeWidth="1.5">
              {/* Radial threads */}
              <line x1="0" y1="0" x2="235" y2="18" />
              <line x1="0" y1="0" x2="210" y2="85" />
              <line x1="0" y1="0" x2="165" y2="165" />
              <line x1="0" y1="0" x2="88" y2="212" />
              <line x1="0" y1="0" x2="20" y2="235" />
              {/* Concentric silk arcs */}
              <path d="M48 4 Q42 22 34 34 Q22 42 4 48" />
              <path d="M95 8 Q84 42 66 66 Q42 84 8 95" />
              <path d="M145 12 Q128 62 100 100 Q62 128 12 145" />
              <path d="M195 16 Q170 84 134 134 Q84 170 16 195" />
              <path d="M230 18 Q202 100 162 162 Q100 202 18 230" />
            </g>
            {/* Dangling spider when outcomes is super low */}
            {weights.outcomes <= 10 && (
              <g>
                <line x1="134" y1="134" x2="134" y2="182" stroke="#5b5346" strokeWidth="1.2" />
                <circle cx="134" cy="186" r="5" fill="#16130e" />
                <circle cx="134" cy="193" r="3.5" fill="#16130e" />
                <path
                  d="M129 185 L121 180 M129 187 L120 189 M129 190 L122 196 M139 185 L147 180 M139 187 L148 189 M139 190 L146 196"
                  stroke="#16130e"
                  strokeWidth="1.4"
                />
              </g>
            )}
          </svg>

          {/* Bottom-right cobweb */}
          <svg
            className="absolute bottom-0 right-0 h-52 w-52 rotate-180 transition-opacity duration-300 sm:h-64 sm:w-64"
            style={{ opacity: 0.22 + cobwebLevel * 0.6 }}
            viewBox="0 0 240 240"
            fill="none"
          >
            <g stroke="#5b5346" strokeWidth="1.5">
              <line x1="0" y1="0" x2="235" y2="20" />
              <line x1="0" y1="0" x2="205" y2="95" />
              <line x1="0" y1="0" x2="160" y2="160" />
              <line x1="0" y1="0" x2="90" y2="208" />
              <line x1="0" y1="0" x2="18" y2="235" />
              <path d="M52 5 Q44 26 35 35 Q26 44 5 52" />
              <path d="M105 9 Q90 48 70 70 Q48 90 9 105" />
              <path d="M160 14 Q138 72 108 108 Q72 138 14 160" />
              <path d="M215 19 Q186 96 146 146 Q96 186 19 215" />
            </g>
          </svg>
        </>
      )}

      {/* 3. Tuition Whales Cash Vignette & Floating Badges */}
      {whaleLevel > 0 && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: whaleLevel * 0.75,
            boxShadow: "inset 0 0 110px rgba(240, 179, 35, 0.35)",
          }}
        >
          <div className="sim-float-1 absolute left-[8%] top-[28%] select-none text-2xl font-black text-amber-600/45">
            💸 $55k/yr
          </div>
          <div className="sim-float-2 absolute right-[9%] top-[52%] select-none text-2xl font-black text-amber-600/45">
            🐋 TUITION WHALE
          </div>
          <div className="sim-float-1 absolute left-[12%] bottom-[22%] select-none text-xl font-black text-amber-600/40">
            💰 INTL RATIO 100%
          </div>
        </div>
      )}

      {/* 4. Sustainability PDFs Greenwash Watermark */}
      {pdfLevel > 0 && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: pdfLevel * 0.42,
            background:
              "radial-gradient(circle at 80% 20%, rgba(16, 185, 129, 0.22), transparent 60%)",
          }}
        >
          <div className="absolute right-8 top-28 -rotate-12 select-none rounded-lg border-4 border-emerald-700/45 px-4 py-1.5 font-mono text-sm font-black tracking-widest text-emerald-800/60">
            🌿 100% ESG PDF CERTIFIED™
          </div>
          <div className="absolute bottom-24 left-10 rotate-6 select-none rounded-lg border-4 border-emerald-700/35 px-3 py-1 font-mono text-xs font-black tracking-widest text-emerald-800/50">
            ♻️ RECYCLING BINS COUNTED
          </div>
        </div>
      )}
    </div>
  );
}
