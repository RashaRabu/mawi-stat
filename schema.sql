CREATE TABLE IF NOT EXISTS players (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, updated INTEGER NOT NULL,
 kills INTEGER NOT NULL, deaths INTEGER NOT NULL, seconds INTEGER NOT NULL,
 rank TEXT, team TEXT, money REAL, shards REAL, spawners INTEGER
);
CREATE INDEX IF NOT EXISTS players_name_lookup ON players(name COLLATE NOCASE);

-- Extra fields are separate so an existing players table can be upgraded in place.
CREATE TABLE IF NOT EXISTS player_extra (
 id TEXT PRIMARY KEY, updated INTEGER NOT NULL, platform TEXT, skin TEXT,
 votes INTEGER, months TEXT NOT NULL DEFAULT '{}'
);

-- Daily WIB baseline for changes in SMP leaderboard positions.
CREATE TABLE IF NOT EXISTS rank_start (
 day TEXT NOT NULL, part INTEGER NOT NULL, recorded INTEGER NOT NULL,
 positions TEXT NOT NULL, PRIMARY KEY(day,part)
);

CREATE TABLE IF NOT EXISTS player_career (
 id TEXT PRIMARY KEY, first_join INTEGER, streak INTEGER, best INTEGER
);

-- Private payment ledger. Amounts are signed whole rupiah, month is WIB.
CREATE TABLE IF NOT EXISTS donations (
  ref TEXT PRIMARY KEY, player_id TEXT NOT NULL, amount INTEGER NOT NULL,
  month TEXT NOT NULL, created INTEGER NOT NULL, actor TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS donation_player ON donations(player_id,created);
CREATE TABLE IF NOT EXISTS donor_settings (
  player_id TEXT PRIMARY KEY, show_amount INTEGER NOT NULL DEFAULT 0
);
