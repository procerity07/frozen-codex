-- Run once on databases made before the sync protocol version (December 2026).
ALTER TABLE boxes ADD COLUMN proto INTEGER NOT NULL DEFAULT 1;
