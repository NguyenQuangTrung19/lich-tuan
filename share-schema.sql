CREATE TABLE IF NOT EXISTS publications (
  start TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  modified INTEGER NOT NULL,
  schedule TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  owner_hash TEXT NOT NULL,
  expires INTEGER NOT NULL
);
