CREATE TABLE IF NOT EXISTS ns_rankings (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  rating integer NOT NULL DEFAULT 1000 CHECK (rating >= 100),
  matches integer NOT NULL DEFAULT 0 CHECK (matches >= 0),
  wins integer NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses integer NOT NULL DEFAULT 0 CHECK (losses >= 0)
);
CREATE TABLE IF NOT EXISTS ns_rank_queue (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  joined_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes'
);
CREATE TABLE IF NOT EXISTS ns_rank_queue_lock (id integer PRIMARY KEY CHECK (id=1));
INSERT INTO ns_rank_queue_lock(id) VALUES (1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS ns_ranked_results (
  battle_id uuid PRIMARY KEY REFERENCES ns_battles(id),
  p1 text NOT NULL REFERENCES ns_players(discord_id),
  p2 text NOT NULL REFERENCES ns_players(discord_id),
  winner text NOT NULL REFERENCES ns_players(discord_id),
  winner_delta integer NOT NULL CHECK (winner_delta > 0),
  loser_delta integer NOT NULL CHECK (loser_delta >= 0),
  winner_rating integer NOT NULL,
  loser_rating integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (p1 <> p2 AND winner IN (p1,p2))
);
CREATE INDEX IF NOT EXISTS ns_ranked_results_pair_idx ON ns_ranked_results(p1,p2,created_at);
CREATE INDEX IF NOT EXISTS ns_rank_queue_time_idx ON ns_rank_queue(joined_at);
ALTER TABLE ns_rankings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_rank_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_rank_queue_lock ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_ranked_results ENABLE ROW LEVEL SECURITY;

