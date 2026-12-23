CREATE TABLE IF NOT EXISTS ns_item_events (
  id bigserial PRIMARY KEY,
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  item_id text NOT NULL,
  quantity_delta integer NOT NULL CHECK (quantity_delta <> 0),
  reason text NOT NULL CHECK (reason IN ('purchase','use')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ns_item_events_player_idx ON ns_item_events(discord_id, created_at);
ALTER TABLE ns_item_events ENABLE ROW LEVEL SECURITY;

