-- Adds the anonymous daily count (one total per day, platform and app version). Safe to repeat.
--   npx wrangler d1 execute frozen-codex-sync --remote --file=migrations-4-usage.sql
CREATE TABLE IF NOT EXISTS usage_daily (
  day TEXT NOT NULL,
  platform TEXT NOT NULL,
  version TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, platform, version)
);
