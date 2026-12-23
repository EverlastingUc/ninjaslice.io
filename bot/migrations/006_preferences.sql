CREATE TABLE IF NOT EXISTS ns_preferences (
  discord_id text PRIMARY KEY REFERENCES ns_players(discord_id),
  notifications boolean NOT NULL DEFAULT false,
  private_profile boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS ns_moderation_audit (
  id bigserial PRIMARY KEY,
  guild_id text NOT NULL,
  actor_id text NOT NULL,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE ns_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_moderation_audit ENABLE ROW LEVEL SECURITY;
