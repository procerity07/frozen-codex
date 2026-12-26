CREATE TABLE IF NOT EXISTS boxes (
  id TEXT PRIMARY KEY,
  rev INTEGER NOT NULL,
  data TEXT NOT NULL,
  updated INTEGER NOT NULL,
  proto INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS boxes_updated ON boxes (updated);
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
CREATE TABLE IF NOT EXISTS usage_daily (
  day TEXT NOT NULL,
  platform TEXT NOT NULL,
  version TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, platform, version)
);
