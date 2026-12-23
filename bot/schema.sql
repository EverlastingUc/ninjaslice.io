CREATE TABLE IF NOT EXISTS ns_players (
  discord_id text PRIMARY KEY,
  village text NOT NULL CHECK (village IN ('aquamarine','flamecrest','voltaris','verdantia')),
  guide text NOT NULL CHECK (guide IN ('Aiko','Mira','Sora')),
  fighter text NOT NULL CHECK (fighter IN ('Ren','Kai','Hayato')),
  xp bigint NOT NULL DEFAULT 0 CHECK (xp >= 0),
  coins bigint NOT NULL DEFAULT 0 CHECK (coins >= 0),
  wins integer NOT NULL DEFAULT 0 CHECK (wins >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ns_claims (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  reward_type text NOT NULL CHECK (reward_type IN ('daily','weekly','monthly','yearly')),
  period_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (discord_id, reward_type, period_key)
);
CREATE TABLE IF NOT EXISTS ns_ledger (
  id bigserial PRIMARY KEY,
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  xp_delta bigint NOT NULL,
  coin_delta bigint NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ns_battles (
  id uuid PRIMARY KEY,
  p1 text NOT NULL REFERENCES ns_players(discord_id),
  p2 text REFERENCES ns_players(discord_id),
  status text NOT NULL CHECK (status IN ('pending','active','complete','declined')),
  state jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ns_battles_p1_idx ON ns_battles(p1, status);
CREATE INDEX IF NOT EXISTS ns_battles_p2_idx ON ns_battles(p2, status);


-- Direct client access is denied until explicit policies are designed.
ALTER TABLE ns_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_battles ENABLE ROW LEVEL SECURITY;
