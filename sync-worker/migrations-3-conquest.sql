-- Conquest of Lords sign-up planner (run once on the existing database):
--   npx wrangler d1 execute frozen-codex-sync --remote --file=migrations-3-conquest.sql
CREATE TABLE IF NOT EXISTS cl_events (
  id TEXT PRIMARY KEY,
  key_hash TEXT NOT NULL,
  settings TEXT NOT NULL,
  draft TEXT,
  pub TEXT,
  live TEXT,
  rev INTEGER NOT NULL DEFAULT 1,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS cl_events_updated ON cl_events (updated);
CREATE TABLE IF NOT EXISTS cl_signups (
  event_id TEXT NOT NULL,
  sid_hash TEXT NOT NULL,
  data TEXT NOT NULL,
  updated INTEGER NOT NULL,
  PRIMARY KEY (event_id, sid_hash)
);
