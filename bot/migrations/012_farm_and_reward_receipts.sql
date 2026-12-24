-- Minimal anti-abuse receipts survive account deletion. They contain no balances.
CREATE TABLE IF NOT EXISTS ns_reward_receipts (
  discord_id text NOT NULL,
  reward_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (discord_id,reward_key)
);
INSERT INTO ns_reward_receipts(discord_id,reward_key)
  SELECT discord_id,'period:' || reward_type || ':' || period_key FROM ns_claims
  ON CONFLICT DO NOTHING;
INSERT INTO ns_reward_receipts(discord_id,reward_key)
  SELECT discord_id,'quest:' || quest_id || ':' || period_key FROM ns_quest_progress
  WHERE claimed_at IS NOT NULL ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS ns_farm_plots (
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  slot integer NOT NULL CHECK (slot BETWEEN 1 AND 2),
  crop text NOT NULL CHECK (crop IN ('healing_herb','focus_root')),
  ready_at timestamptz NOT NULL,
  PRIMARY KEY (discord_id,slot)
);
CREATE TABLE IF NOT EXISTS ns_farm_cooldowns (
  discord_id text NOT NULL,
  slot integer NOT NULL CHECK (slot BETWEEN 1 AND 2),
  ready_at timestamptz NOT NULL,
  PRIMARY KEY (discord_id,slot)
);
CREATE TABLE IF NOT EXISTS ns_account_cooldowns (
  discord_id text PRIMARY KEY,
  reset_at timestamptz NOT NULL,
  ranked_after timestamptz NOT NULL
);
ALTER TABLE ns_reward_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_farm_plots ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_farm_cooldowns ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_account_cooldowns ENABLE ROW LEVEL SECURITY;
