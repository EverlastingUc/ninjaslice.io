CREATE TABLE IF NOT EXISTS ns_world_position (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  place text NOT NULL
);
CREATE TABLE IF NOT EXISTS ns_world_gather (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  place text NOT NULL,
  ready_at timestamptz NOT NULL,
  PRIMARY KEY(discord_id,place)
);
CREATE TABLE IF NOT EXISTS ns_world_events (
  element text PRIMARY KEY CHECK (element IN ('fairy','dark','dragon')),
  ends_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS ns_guardian_battles (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  guardian text NOT NULL,
  state jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE ns_world_position ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_world_gather ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_world_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_guardian_battles ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS ns_world_pets (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  equipped boolean NOT NULL DEFAULT false
);
ALTER TABLE ns_world_pets ENABLE ROW LEVEL SECURITY;
