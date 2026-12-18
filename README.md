# qs.wtf

![qs.wtf — Delusion vs. Reality: an audit of the QS World University Rankings](docs/images/banner.svg)

**Live: [qs.wtf](https://qs.wtf)** · 191 universities · Reality Rank 1–191 · [Methodology](https://qs.wtf/methodology) · [About](https://qs.wtf/about)

> **Satire & parody project. Not affiliated with Quacquarelli Symonds (QS).**

An interactive satire & reality audit of the QS World University Rankings, re-ranking 191 Top-200 universities across two modes:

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

## SEO / sitemap（build 時自動生成）

`npm run build` 嘅 postbuild 會跑 `tools/build-icons.mjs` 之後再跑
`tools/build-seo.mjs`，由 `src/data/universities.js`（191 間學校唯一
數據源）生成，唔使人手維護、唔使 commit 生成頁：

- `dist/about.html`、`dist/methodology.html`、`dist/privacy.html`
  （URL `/about`、`/methodology`、`/privacy`；SPA hash 版 `/#/about`
  等保留唔郁，舊分享連結照用）。文字跟 `src/components/InfoPages.jsx`
  英文版，改嗰邊記得同步 `tools/build-seo.mjs` 入面嘅 INFO。
- `dist/university/<slug>.html` ×191（URL `/university/<slug>`）。
  slug 由數據 `id` 穩定生成（底線轉連字號，例 `ut_austin` →
  `ut-austin`）；改 id 即改 URL，唔好隨便改。
- `dist/sitemap.xml`：195 條（首頁 + 3 資訊頁 + 191 學校頁），
  零 hash、零跨 host。`public/sitemap.xml` 只係未跑 build-seo 時嘅
  核心 4 頁 fallback，build 時會俾 dist 版覆蓋。
- `lastmod` 用 `tools/build-seo.mjs` 嘅 `CONTENT_DATE`（內容/數據
  最後實質更新日），唔係 build 日；改排名數據或靜態頁文字時一齊更新佢。
- 數據格式唔啱（唔係 191 間、Reality Rank 唔唯一 1–191、slug 撞名、
  缺必填欄）build-seo 會 throw 令 build fail，唔會靜靜雞出錯 sitemap。
- Reality Rank 係編輯意見、冇公式，方法論權重只係參考權重；
  所有生成頁文案都照呢個講法。
- `public/robots.txt` 已有 `Sitemap: https://qs.wtf/sitemap.xml`。
  部署後喺 Google Search Console 提交 `https://qs.wtf/sitemap.xml`。
