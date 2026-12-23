CREATE TABLE IF NOT EXISTS ns_quest_progress (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  quest_id text NOT NULL,
  period_key text NOT NULL,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  claimed_at timestamptz,
  PRIMARY KEY (discord_id, quest_id, period_key)
);
CREATE TABLE IF NOT EXISTS ns_inventory (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  item_id text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (discord_id, item_id)
);
ALTER TABLE ns_quest_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_inventory ENABLE ROW LEVEL SECURITY;

