CREATE TABLE IF NOT EXISTS players (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, updated INTEGER NOT NULL,
 kills INTEGER NOT NULL, deaths INTEGER NOT NULL, seconds INTEGER NOT NULL,
 rank TEXT, team TEXT, money REAL, shards REAL, spawners INTEGER
);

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
