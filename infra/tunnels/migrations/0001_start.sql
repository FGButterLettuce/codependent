CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  max_friends INTEGER NOT NULL DEFAULT 3,
  max_computers INTEGER NOT NULL DEFAULT 3
) STRICT;

CREATE TABLE link_requests (
  id TEXT PRIMARY KEY,
  secret_hash TEXT NOT NULL,
  environment_id TEXT NOT NULL,
  computer_name TEXT NOT NULL,
  origin_port INTEGER NOT NULL,
  check_code TEXT NOT NULL,
  account_id TEXT,
  account_email TEXT,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE computers (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts (id),
  account_email TEXT NOT NULL,
  environment_id TEXT NOT NULL,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  hostname TEXT NOT NULL UNIQUE,
  origin_port INTEGER NOT NULL,
  tunnel_id TEXT,
  dns_record_id TEXT,
  UNIQUE (account_id, environment_id)
) STRICT;

CREATE TABLE invites (
  code_hash TEXT PRIMARY KEY,
  computer_id TEXT NOT NULL REFERENCES computers (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  accepted_by TEXT,
  expires_at INTEGER NOT NULL
) STRICT;

-- One row per person, however many of their devices or your computers they use.
CREATE TABLE friends (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts (id),
  friend_account_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  UNIQUE (account_id, friend_account_id)
) STRICT;
