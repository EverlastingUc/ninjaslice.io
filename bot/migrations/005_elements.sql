CREATE TABLE IF NOT EXISTS ns_element_unlocks (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  element text NOT NULL CHECK (element IN ('water','fire','electric','grass')),
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (discord_id, element)
);
CREATE TABLE IF NOT EXISTS ns_equipped_elements (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  element text NOT NULL CHECK (element IN ('water','fire','electric','grass'))
);
CREATE TABLE IF NOT EXISTS ns_element_trials (
  id uuid PRIMARY KEY,
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  element text NOT NULL CHECK (element IN ('water','fire','electric','grass')),
  state jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('active','won','failed','abandoned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '15 minutes'
);
CREATE UNIQUE INDEX IF NOT EXISTS ns_one_active_trial ON ns_element_trials(discord_id) WHERE status='active';
ALTER TABLE ns_element_unlocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_equipped_elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_element_trials ENABLE ROW LEVEL SECURITY;
