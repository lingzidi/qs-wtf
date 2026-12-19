# qs.wtf

![qs.wtf — Delusion vs. Reality: an audit of the QS World University Rankings](docs/images/banner.svg)

**Live: [qs.wtf](https://qs.wtf)** · 200 universities · Reality Rank 1–200 · [Methodology](https://qs.wtf/methodology) · [About](https://qs.wtf/about)

> **Satire & parody project. Not affiliated with Quacquarelli Symonds (QS).**

An interactive satire & reality audit of the QS World University Rankings, re-ranking 200 Top-200 universities across two modes:

- **Reality Mode**: Re-ranks universities by ROI, research rigor, job market outcomes, and historical honors (Nobel / Fields / Turing / ARWU / Nature Index / US News).
- **Delusion Mode**: Extreme satire where paper volume, sustainability PDFs, and international tuition-whale padding reign supreme.
- **Interactive Features**: Rig-Your-Own-QS Simulator, Pay-to-Rank methodology breakdown, mode-specific cursor & hover FX, expandable Receipts & historical pedigree, and one-click roast sharing.

![Reality Mode, Delusion Mode and the Rig Your Own QS simulator](docs/images/modes.svg)

## Honesty note

Reality Ranks are **editorial opinion, not a formula**. Scores are hand-assigned; the methodology weights are reference weights for editorial discussion, and per-school sources are ranking-index benchmarks, not per-school pulled data. The simulator re-ranks a separate Rigged Top 10 — it does not change the main Reality Rank.

## Tech Stack
- React + Vite + Tailwind CSS v4 + Lucide Icons

## Local Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## SEO / sitemap (generated at build time)

The `npm run build` postbuild step runs `tools/build-icons.mjs` and then
`tools/build-seo.mjs`, generating pages from `src/data/universities.js`
(the single data source for all 200 universities). No manual maintenance
is needed, and the generated pages do not need to be committed:

- `dist/about.html`, `dist/methodology.html`, `dist/privacy.html`
  (URLs `/about`, `/methodology`, `/privacy`; the SPA hash versions such
  as `/#/about` are kept as-is, so old shared links still work). The copy
  follows the English version in `src/components/InfoPages.jsx` — if you
  change it there, remember to sync the INFO block in
  `tools/build-seo.mjs`.
- `dist/university/<slug>.html` x200 (URL `/university/<slug>`).
  Slugs are generated stably from the data `id` (underscores become
  hyphens, e.g. `ut_austin` -> `ut-austin`); changing an id changes the
  URL, so do not change ids casually.
- `dist/sitemap.xml`: 204 entries (homepage + 3 info pages + 200
  university pages), with no hashes and no cross-host URLs.
  `public/sitemap.xml` is only a 4-page core fallback for when build-seo
  has not run; the dist version overwrites it at build time.
- `lastmod` uses `CONTENT_DATE` in `tools/build-seo.mjs` (the date the
  content/data was last substantively updated), not the build date;
  update it whenever ranking data or static-page copy changes.
- If the data format is wrong (not 200 universities, Reality Rank not
  unique across 1-200, slug collisions, missing required fields),
  build-seo throws and fails the build rather than silently emitting a
  broken sitemap.
- Reality Rank is editorial opinion, not a formula, and the methodology
  weights are reference weights only; all generated-page copy follows
  this wording.
- `public/robots.txt` already includes
  `Sitemap: https://qs.wtf/sitemap.xml`. After deploying, submit
  `https://qs.wtf/sitemap.xml` in Google Search Console.
