CREATE TABLE IF NOT EXISTS publications (
  start TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  modified INTEGER NOT NULL,
  schedule TEXT NOT NULL
);
