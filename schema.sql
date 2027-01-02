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

-- Ordered public display names configured by the server administrator.
CREATE TABLE IF NOT EXISTS top_donors (
  id INTEGER PRIMARY KEY CHECK (id=1), names TEXT NOT NULL
);

-- Complete set of LuckPerms groups that currently inherit from custom.
CREATE TABLE IF NOT EXISTS custom_groups (
  id INTEGER PRIMARY KEY CHECK (id=1), names TEXT NOT NULL
);
