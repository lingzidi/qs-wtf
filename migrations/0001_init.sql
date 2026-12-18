-- qs.wtf community & fairness D1 schema
-- Apply locally:  npx wrangler d1 migrations apply qs-wtf-db --local
-- Apply remotely: npx wrangler d1 migrations apply qs-wtf-db --remote

CREATE TABLE IF NOT EXISTS weight_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vibes INTEGER NOT NULL CHECK (vibes >= 0 AND vibes <= 100),
  whales INTEGER NOT NULL CHECK (whales >= 0 AND whales <= 100),
  pdfs INTEGER NOT NULL CHECK (pdfs >= 0 AND pdfs <= 100),
  outcomes INTEGER NOT NULL CHECK (outcomes >= 0 AND outcomes <= 100),
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_weight_votes_created ON weight_votes(created_at);

CREATE TABLE IF NOT EXISTS duel_ratings (
  uni_id TEXT PRIMARY KEY,
  elo REAL NOT NULL DEFAULT 1500,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  matches INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_duel_ratings_elo ON duel_ratings(elo DESC);

CREATE TABLE IF NOT EXISTS duel_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  winner_id TEXT NOT NULL,
  loser_id TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_duel_votes_created ON duel_votes(created_at);

CREATE TABLE IF NOT EXISTS evidence_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uni_id TEXT NOT NULL,
  metric_key TEXT NOT NULL CHECK (metric_key IN ('roi', 'researchRigor', 'jobMarket', 'mentalHealth', 'general')),
  claim TEXT NOT NULL,
  source_url TEXT NOT NULL,
  submitter_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_evidence_uni_status ON evidence_submissions(uni_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_evidence_status ON evidence_submissions(status, created_at ASC);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uni_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  source_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_comments_uni_status ON comments(uni_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status, created_at ASC);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  reset_at INTEGER NOT NULL
);
