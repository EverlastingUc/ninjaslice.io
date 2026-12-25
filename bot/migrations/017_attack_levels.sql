CREATE TABLE IF NOT EXISTS ns_attack_levels (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  move_id text NOT NULL,
  level integer NOT NULL CHECK (level BETWEEN 1 AND 100),
  PRIMARY KEY (discord_id, move_id)
);
ALTER TABLE ns_attack_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_item_events DROP CONSTRAINT IF EXISTS ns_item_events_reason_check;
ALTER TABLE ns_item_events ADD CONSTRAINT ns_item_events_reason_check
  CHECK (reason IN ('purchase','use','reward','unlock','upgrade'));
