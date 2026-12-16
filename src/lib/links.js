// Real, crawlable URLs for the prerendered pages (tools/build-seo.mjs).
// Slug rule must stay identical to build-seo's slugOf: the data id,
// lowercased, underscores turned into hyphens.
export const universityPath = (uni) =>
  `/university/${String(uni.id ?? "").toLowerCase().replace(/_/g, "-")}`;

// A plain left click is intercepted so the SPA keeps its current
// behaviour; modifier / middle / right clicks fall through to the
// real page (new tab / window, copy link, …).
export const isPlainClick = (e) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
