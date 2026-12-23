CREATE TABLE IF NOT EXISTS ns_practice (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  id uuid NOT NULL UNIQUE,
  state jsonb NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '30 minutes'
);
CREATE TABLE IF NOT EXISTS ns_companions (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  name text NOT NULL CHECK (name IN ('Aiko','Mira','Sora','Ren','Kai','Hayato'))
);
ALTER TABLE ns_practice ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_companions ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS ns_exploration (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  village text NOT NULL CHECK (village IN ('aquamarine','flamecrest','voltaris','verdantia')),
  wins integer NOT NULL DEFAULT 0 CHECK (wins >= 0),
  PRIMARY KEY (discord_id,village)
);
ALTER TABLE ns_exploration ENABLE ROW LEVEL SECURITY;
