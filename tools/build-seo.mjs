/* qs.wtf SEO prerender（build 時自動跑，見 package.json postbuild）。
   由 src/data/universities.js（191 間學校唯一數據源）生成：
   1. dist/about.html、dist/methodology.html、dist/privacy.html
      （URL /about 等，由 Cloudflare assets html_handling 派 .html；
      SPA hash 版 /#/about 保留唔郁，分享連結唔受影響。）
   2. dist/university/<slug>.html — 每間學校一頁真實可爬取靜態頁。
      slug 由數據 id 穩定生成（底線轉連字號），撞名即 throw。
   3. dist/sitemap.xml — 覆蓋 public/sitemap.xml 嘅核心頁 fallback 版，
      只列同 host、非 hash、非 redirect 嘅最終 URL。
   lastmod 用 CONTENT_DATE：數據/內容最後實質更新日，唔係 build 日，
   唔扮每日更新。改排名數據或靜態頁文字時，要一齊更新 CONTENT_DATE。
   任何數據格式唔啱（間數、rank 唯一性、必填欄、slug）都會 throw
   令 build loud fail，唔靜靜雞出錯 sitemap。
   Reality Rank 係編輯意見、冇公式；方法論權重只係參考權重——
   本檔所有文案都照呢個講法，唔好改成公式計算。 */
import { writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { UNIVERSITIES, REALITY_SOURCES } from '../src/data/universities.js';
import { getSensitivityMap } from '../src/lib/rig.js';

const CONTENT_DATE = '2026-12-19'; // 靜態 SEO 頁更新日；改數據/文案時更新
const ORIGIN = 'https://qs.wtf';
const dist = new URL('../dist/', import.meta.url);
if (!existsSync(dist)) { console.error('dist/ missing; run vite build first'); process.exit(1); }
if (!/^\d{4}-\d{2}-\d{2}$/.test(CONTENT_DATE)) throw new Error('build-seo: CONTENT_DATE 格式錯誤');

/* ---------- 數據驗證（loud fail） ---------- */
const fail = (msg) => { throw new Error(`build-seo: ${msg}`); };
const EXPECTED_UNIS = 200;
if (!Array.isArray(UNIVERSITIES) || UNIVERSITIES.length !== EXPECTED_UNIS) {
  fail(`expected ${EXPECTED_UNIS} universities, got ${UNIVERSITIES?.length}`);
}
if (!Array.isArray(REALITY_SOURCES) || !REALITY_SOURCES.length
    || REALITY_SOURCES.some((s) => !s.label || !/^https:\/\//.test(s.url ?? ''))) {
  fail('REALITY_SOURCES 解析失敗');
}
const slugOf = (u) => String(u.id ?? '').toLowerCase().replace(/_/g, '-');
const seenSlug = new Map();
const seenReality = new Set();
for (const u of UNIVERSITIES) {
  const slug = slugOf(u);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail(`slug 唔合格: ${u.id} -> ${slug}`);
  if (seenSlug.has(slug)) fail(`slug 撞名: ${slug} (${seenSlug.get(slug)} / ${u.id})`);
  seenSlug.set(slug, u.id);
  for (const f of ['name', 'shortName', 'country', 'region']) {
    if (!u[f] || typeof u[f] !== 'string') fail(`${u.id}: 缺 ${f}`);
  }
  if (!Number.isInteger(u.qsRank) || u.qsRank < 1 || u.qsRank > 200) fail(`${u.id}: qsRank 唔合格 ${u.qsRank}`);
  if (!Number.isInteger(u.realityRank) || u.realityRank < 1 || u.realityRank > EXPECTED_UNIS) fail(`${u.id}: realityRank 唔合格`);
  if (seenReality.has(u.realityRank)) fail(`realityRank 重複: ${u.realityRank}`);
  seenReality.add(u.realityRank);
  if (!Number.isInteger(u.delusionRank) || u.delusionRank < 1 || u.delusionRank > EXPECTED_UNIS) fail(`${u.id}: delusionRank 唔合格`);
  for (const [mode, m] of [['reality', u.reality], ['delusion', u.delusion]]) {
    if (!m?.headline || !(m.roast || m.pitch) || !m.metrics) fail(`${u.id}: 缺 ${mode} headline/roast/metrics`);
    for (const [k, v] of Object.entries(m.metrics)) {
      if (typeof v !== 'number' || v < 0 || v > 100) fail(`${u.id}: ${mode} metric ${k}=${v}`);
    }
  }
  if (!u.honors?.summary) fail(`${u.id}: 缺 honors.summary`);
}
for (let i = 1; i <= EXPECTED_UNIS; i++) if (!seenReality.has(i)) fail(`realityRank ${i} 缺失`);

/* ---------- 共用 ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
const CSS = `*{box-sizing:border-box}body{margin:0;background:#f7f5f0;color:#16130e;font-family:-apple-system,BlinkMacSystemFont,"PingFang HK","PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif;line-height:1.65}
main{max-width:860px;margin:0 auto;padding:28px 18px 56px}
a{color:#9c0c24}nav.top{display:flex;flex-wrap:wrap;gap:14px;font-weight:800;font-size:14px;margin-bottom:22px}
nav.top a{text-decoration:none}nav.top .brand{color:#16130e;font-size:20px;font-weight:900}
.kicker{font-size:12px;font-weight:900;letter-spacing:.18em;color:#c8102e;text-transform:uppercase}
h1{font-family:Georgia,"Songti TC","PMingLiU",serif;font-size:clamp(28px,6vw,44px);line-height:1.15;margin:10px 0 14px}
h2{font-family:Georgia,"Songti TC","PMingLiU",serif;font-size:22px;margin:30px 0 8px}
p,li{color:#4c463c}b,strong{color:#16130e}
.card{background:#fff;border:3px solid #16130e;box-shadow:6px 6px 0 #16130e;padding:18px;margin:18px 0}
.ranks{display:flex;flex-wrap:wrap;gap:12px}.rank{flex:1 1 150px;border:2px solid #16130e;padding:12px;background:#f7f5f0}
.rank .n{font-family:Georgia,serif;font-size:34px;font-weight:900;line-height:1}.rank .l{font-size:12px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#c8102e}
table{width:100%;border-collapse:collapse;font-size:14px;margin:10px 0}th,td{border:1px solid #d8d2c4;padding:7px 9px;text-align:left}th{background:#f7f5f0}
footer{margin-top:40px;border-top:2px solid #d8d2c4;padding-top:16px;font-size:14px}`;
function page({ path, title, desc, kicker, h1, body, ld }) {
  const url = ORIGIN + path;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${url}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${ORIGIN}/og-image.png" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<meta name="twitter:image" content="${ORIGIN}/og-image.png" />
<meta name="theme-color" content="#c8102e" />
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<script type="application/ld+json">${jsonLd(ld)}</script>
<style>${CSS}</style>
</head>
<body>
<main>
<nav class="top"><a class="brand" href="/">qs.wtf</a><a href="/">Ranking</a><a href="/about">About</a><a href="/methodology">Methodology</a><a href="/privacy">Privacy</a></nav>
<span class="kicker">${esc(kicker)}</span>
<h1>${esc(h1)}</h1>
${body}
<footer><p><a href="/">← Back to the audit</a> · <a href="/methodology">How the Reality ranking works</a></p>
<p>qs.wtf is a satire and parody project. Not affiliated with Quacquarelli Symonds (QS).</p></footer>
</main>
</body>
</html>
`;
}
const webPageLd = (path, name, desc, type = 'WebPage') => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': type, '@id': ORIGIN + path, url: ORIGIN + path, name, description: desc,
      inLanguage: 'en', dateModified: CONTENT_DATE,
      isPartOf: { '@type': 'WebSite', name: 'qs.wtf', url: ORIGIN + '/' } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'qs.wtf', item: ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name, item: ORIGIN + path } ] },
  ],
});

/* ---------- 靜態資訊頁（文字跟 SPA InfoPages.jsx 英文版） ---------- */
const INFO = [
  { path: '/about', file: 'about.html', kicker: 'ABOUT', h1: 'What is qs.wtf?',
    title: 'What is qs.wtf? — About | qs.wtf',
    desc: 'qs.wtf is a satire and parody audit of the QS World University Rankings — not affiliated with QS. It re-ranks the Top 200 by a subjective Reality standard: ROI, research rigor and job outcomes.',
    ldType: 'AboutPage',
    body: `<p><b>qs.wtf is a satire and parody project.</b> It is not affiliated with Quacquarelli Symonds (QS), and it is not a ranking agency. It re-ranks the QS World University Rankings' Top 200 by a deliberately subjective &ldquo;Reality&rdquo; standard — actual ROI, research rigor and job outcomes, as judged by the authors — and then roasts the gap between that and the official QS order.</p>
<p>The joke only works if you know it's a joke: every university card shows both numbers side by side, QS vs. Reality, so you can disagree with either. If you think Sydney belongs at #18, or at #81, or at #7 — congratulations, you now understand why ranking methodology is a fight, not a fact.</p>
<h2>Who made this?</h2>
<p>An independent satire project. No university, ranking agency, admissions consultancy or HR department was involved, consulted, or harmed. The &ldquo;Buy QS Survey Curation&rdquo; button is a joke; it does not charge you anything, and no invoice exists.</p>
<p>Interactive version: <a href="/#/about">qs.wtf/#/about</a></p>` },
  { path: '/methodology', file: 'methodology.html', kicker: 'METHODOLOGY', h1: "How the ‘Reality’ ranking works",
    title: "How the ‘Reality’ ranking works — Methodology | qs.wtf",
    desc: 'QS ranks shown are QS 2025. Reality Ranks 1–200 are editorial opinion with no formula; includes Z-score simulator standardization, QS ≤ 200 right-truncation, ordinal rank caveats, and community voting.',
    ldType: 'WebPage',
    body: `<p><b>QS ranks shown are QS World University Rankings 2025.</b> Where the QS 2026 edition has since moved a university (for example, the University of Sydney is =25 in QS 2026, not #18), the card's Receipts note it — the QS 2025 number is kept so the original audit stays comparable.</p>
<h2>Reality Rank</h2>
<p>Reality Ranks are unique and sequential, 1–200, sorted by the authors' subjective judgement of ROI, research rigor, job market outcomes and historical pedigree. Ties are broken by QS rank, then alphabetically. The ranking is an opinion, not a measurement — that is the entire point of the site.</p>
<p><b>There is no formula.</b> The four factors below are the indicative weights the editors used as a guide when arguing about each school — they are not plugged into an equation, and no Reality Rank is computed from them. If anyone claims a precise score for a school, they are making it up.</p>
<table><thead><tr><th>Factor</th><th>Indicative weight</th><th>Nominal reference benchmarks</th></tr></thead><tbody>
<tr><td><b>Tuition ROI</b></td><td>~30%</td><td>Graduate salary / tuition data (general reference — not pulled per school)</td></tr>
<tr><td><b>Research rigor</b></td><td>~30%</td><td>ARWU, Nature Index, CSRankings</td></tr>
<tr><td><b>Job market outcomes</b></td><td>~25%</td><td>Employer reputation &amp; graduate outcomes (general reference)</td></tr>
<tr><td><b>Historical pedigree</b></td><td>~15%</td><td>Nobel / Fields / Turing counts, as listed in each card's Receipts</td></tr>
</tbody></table>
<p>The benchmark pages above are <b>reference points, not data pulls</b>: the editors consulted ARWU, Nature Index and CSRankings while forming their judgement, but did not scrape or import per-school numbers from them. Every card's Receipts links to the same benchmark indexes so you can check them yourself.</p>
<h2>Delusion Rank</h2>
<p>Delusion Mode is the extreme satire: universities are ranked by paper volume, sustainability PDFs and international tuition-whale padding. Paper printers and tuition farms go to the top; small, specialised US elites get exiled to the #180s. It is a caricature of QS's incentives, not a claim about any school.</p>
<h2>The Rig Simulator</h2>
<p>The simulator really re-ranks: the four slider weights are normalised and applied across all 200 schools, producing your Top 10 live. <b>The formula is real; the scores are this site's subjective editorial scores, not official data.</b> By default, the simulator applies <b>Z-score standardization</b> (mean 0, SD 1 per factor before weighting) so high-variance factors do not silently dominate the weights; you can toggle back to raw 0–100 scores anytime. Each slider weighs a public mapping of the editorial scores already on each card: HR Vibes &amp; Surveys = average(HR Vibes, Survey Clout); Foreign Tuition Whales = Intl Cash Cows score; Sustainability PDFs = ESG PDFs score; Actual Jobs &amp; ROI = average(Tuition ROI, Research Rigor, Job Market). The Sanity / Weather score is not an input. Your rigged list never changes the main Reality Rank. Recipes are shareable via a <code>?rig=</code> link.</p>
<h2>Scores &amp; Community Participation</h2>
<p>The four Reality metrics (Tuition ROI, Research Rigor, Job Market, Sanity / Weather) and the four Delusion metrics (HR Vibes, Survey Clout, Intl Cash Cows, ESG PDFs) are 0–100 editorial scores, with each school's plausible-weight sensitivity range shown openly. Visitors can submit simulator weights to power the public median Community Rank (displayed side-by-side with Editorial Reality), vote in head-to-head school duels to build a live Elo board, and submit sourced evidence or pre-moderated comments on every university page.</p>
<h2>Known Limitations (Honest Disclosure)</h2>
<ul>
<li><b>Labor-market &amp; STEM bias:</b> Weighting career ROI globally inevitably favors high-wage economies (especially the US) and engineering/finance-heavy schools over liberal arts or public-service universities. Use the <b>Within-Country</b> toggle on the interactive scatter chart to compare schools inside the same labor market.</li>
<li><b>Right-truncation bias (QS &le; 200):</b> Our dataset is pre-filtered by QS 2025 Top 200 (200 schools), which introduces right-truncation bias and excludes elite specialist or liberal-arts colleges outside QS Top 200.</li>
<li><b>Ordinal ranks &amp; Z-score standardization:</b> Rank deltas (&Delta;R = QS &minus; Reality) are ordinal, not cardinal — moving from #1 to #11 is not equivalent to #150 to #160. The simulator defaults to <b>Z-score standardization</b> (mean 0, SD 1 per factor) so wider-variance metrics don't silently dominate, and every school publishes its plausible-weight sensitivity range.</li>
</ul>
<h2>Corrections</h2>
<p>Found a factual error in a Receipt (a wrong Nobel count, a stale benchmark)? Submit a sourced link on that school's page — the Receipts are meant to be checkable. The Reality Rank itself is an opinion and will not be &ldquo;corrected&rdquo;.</p>
<p>Interactive version: <a href="/#/methodology">qs.wtf/#/methodology</a></p>` },
  { path: '/privacy', file: 'privacy.html', kicker: 'PRIVACY', h1: 'Privacy: no accounts, minimal data',
    title: 'Privacy: no accounts, minimal data | qs.wtf',
    desc: 'qs.wtf has no accounts, no analytics, and no tracking pixels. Community submissions store only salted SHA-256 IP hashes for rate limiting — raw IPs are never stored.',
    ldType: 'WebPage',
    body: `<p><b>qs.wtf has no accounts, no analytics, and no tracking pixels.</b> Browsing the ranking stores only your language preference in localStorage (<code>qswtf_lang</code>).</p>
<ul>
<li>When you voluntarily submit a weight vote, school duel pick, evidence link, or comment, the server stores your submission along with a salted SHA-256 hash of your IP solely for anti-spam rate limiting — <b>raw IP addresses are never stored</b>.</li>
<li>Comments and evidence are pre-moderated before appearing publicly. Compare picks are never stored on the server.</li>
</ul>
<p>Interactive version: <a href="/#/privacy">qs.wtf/#/privacy</a></p>` },
];

/* ---------- 學校頁 ---------- */
const byReality = [...UNIVERSITIES].sort((a, b) => a.realityRank - b.realityRank);
const sensitivityMap = getSensitivityMap(UNIVERSITIES);
const REALITY_LABELS = { roi: 'Tuition ROI', researchRigor: 'Research Rigor', jobMarket: 'Job Market', mentalHealth: 'Sanity / Weather' };
const DELUSION_LABELS = { academicRep: 'HR Vibes', employerRep: 'Survey Clout', intlRatio: 'Intl Cash Cows', sustainability: 'ESG PDFs' };
const metricRows = (metrics, labels) => Object.entries(metrics)
  .map(([k, v]) => `<tr><td>${esc(labels[k] ?? k)}</td><td><b>${v}</b> / 100</td></tr>`).join('\n');

function uniPage(u) {
  const slug = slugOf(u);
  const path = `/university/${slug}`;
  const url = ORIGIN + path;
  const title = `${u.name} — QS 2025 #${u.qsRank} vs Reality #${u.realityRank} | qs.wtf`;
  const desc = clip(`${u.name} (${u.country}): QS World University Rankings 2025 #${u.qsRank}, qs.wtf Reality Rank #${u.realityRank} (editorial opinion, no formula). ${u.reality.headline}`, 300);
  const idx = byReality.findIndex((x) => x.id === u.id);
  const prev = byReality[idx - 1], next = byReality[idx + 1];
  const neighbour = (x, label) => x
    ? `<a href="/university/${slugOf(x)}">${label}: Reality #${x.realityRank} ${esc(x.name)}</a>` : '';
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: title, description: desc, inLanguage: 'en',
        dateModified: CONTENT_DATE,
        isPartOf: { '@type': 'WebSite', name: 'qs.wtf', url: ORIGIN + '/' },
        about: { '@type': 'CollegeOrUniversity', name: u.name, alternateName: u.shortName,
          address: { '@type': 'PostalAddress', addressCountry: u.country } } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'qs.wtf', item: ORIGIN + '/' },
        { '@type': 'ListItem', position: 2, name: u.name, item: url } ] },
    ],
  };
  const sens = sensitivityMap.get(u.id);
  const body = `<p><b>${esc(u.shortName)}</b> · ${esc(u.country)} · ${esc(u.region)}</p>
<div class="card"><div class="ranks">
<div class="rank"><div class="l">QS 2025 rank</div><div class="n">#${u.qsRank}</div></div>
<div class="rank"><div class="l">Reality Rank (editorial)</div><div class="n">#${u.realityRank}</div></div>
<div class="rank"><div class="l">Delusion Rank (satire)</div><div class="n">#${u.delusionRank}</div></div>
${sens ? `<div class="rank"><div class="l">Sensitivity range</div><div class="n">#${sens.minRank}–#${sens.maxRank}</div></div>` : ''}
</div>
<p>Reality Rank is this site's editorial opinion — there is no formula behind it (see <a href="/methodology">Methodology</a>). QS rank shown is QS World University Rankings 2025.</p>
<p><a href="/#school=${esc(slug)}"><b>Open interactive page for ${esc(u.shortName)} (Sensitivity, Submit Evidence &amp; Moderated Comments) →</b></a></p>
<p><a href="/#uni=${esc(u.id)}">View card on the main ranking</a></p></div>
<h2>Reality take</h2>
<p><b>${esc(u.reality.headline)}</b></p>
<p>${esc(u.reality.roast)}</p>
<table><thead><tr><th>Editorial score (0–100, opinion not official data)</th><th>Score</th></tr></thead>
<tbody>${metricRows(u.reality.metrics, REALITY_LABELS)}</tbody></table>
<h2>Delusion take (satire)</h2>
<p><b>${esc(u.delusion.headline)}</b></p>
<p>${esc(u.delusion.pitch)}</p>
<table><thead><tr><th>Delusion score (0–100, satire)</th><th>Score</th></tr></thead>
<tbody>${metricRows(u.delusion.metrics, DELUSION_LABELS)}</tbody></table>
<h2>Receipts</h2>
<p>${esc(u.honors.summary)}</p>
${u.honors.awards ? `<p><b>Awards:</b> ${esc(u.honors.awards)}</p>` : ''}
${u.honors.alumni ? `<p><b>Notable names:</b> ${esc(u.honors.alumni)}</p>` : ''}
${u.honors.benchmark ? `<p><b>Benchmarks:</b> ${esc(u.honors.benchmark)}</p>` : ''}
<h2>Reference benchmarks</h2>
<p>Reference points the editors consulted — not per-school data pulls:</p>
<ul>${REALITY_SOURCES.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.label)}</a></li>`).join('\n')}</ul>
<p>${[neighbour(prev, '← Previous'), neighbour(next, 'Next →')].filter(Boolean).join(' · ')}</p>`;
  return { path, file: `university/${slug}.html`,
    html: page({ path, title, desc, kicker: `REALITY #${u.realityRank} · QS 2025 #${u.qsRank}`, h1: u.name, body, ld }) };
}

/* ---------- 生成 + 寫檔前驗證 ---------- */
const pages = [
  ...INFO.map((p) => ({ path: p.path, file: p.file,
    html: page({ ...p, ld: webPageLd(p.path, p.h1, p.desc, p.ldType) }) })),
  ...byReality.map(uniPage),
];
const urls = [`${ORIGIN}/`, ...pages.map((p) => ORIGIN + p.path)];
if (urls.length !== EXPECTED_UNIS + 4) fail(`sitemap 應為 ${EXPECTED_UNIS + 4} 條（首頁+3資訊頁+${EXPECTED_UNIS}學校），實際 ${urls.length}`);
if (new Set(urls).size !== urls.length) fail('sitemap URL 重複');
for (const u of urls) {
  const parsed = new URL(u);
  if (parsed.origin !== ORIGIN || parsed.hash || parsed.search) fail(`sitemap URL 唔合格: ${u}`);
}
for (const p of pages) {
  if (!p.html.includes(`<link rel="canonical" href="${ORIGIN + p.path}" />`)) fail(`${p.path}: canonical 唔自指`);
  const m = p.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!m) fail(`${p.path}: 缺 JSON-LD`);
  JSON.parse(m[1]); // parse 唔到即 throw，build loud fail
  if (!/<h1>/.test(p.html)) fail(`${p.path}: 缺 H1`);
  if (/github\.com/i.test(p.html)) fail(`${p.path}: 唔可以有公開 GitHub 連結`);
}

rmSync(new URL('university/', dist), { recursive: true, force: true });
mkdirSync(new URL('university/', dist), { recursive: true });
for (const p of pages) writeFileSync(new URL(p.file, dist), p.html);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${CONTENT_DATE}</lastmod>\n  </url>`).join('\n')}
</urlset>
`;
writeFileSync(new URL('sitemap.xml', dist), sitemap);
console.log(`build-seo: ${pages.length} static pages (3 info + ${EXPECTED_UNIS} university) + sitemap ${urls.length} urls (lastmod ${CONTENT_DATE})`);
