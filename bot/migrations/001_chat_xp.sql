CREATE TABLE IF NOT EXISTS ns_chat_settings (
  guild_id text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false,
  updated_by text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ns_chat_settings_audit (
  id bigserial PRIMARY KEY,
  guild_id text NOT NULL,
  actor_id text NOT NULL,
  enabled boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ns_chat_progress (
  guild_id text NOT NULL REFERENCES ns_chat_settings(guild_id),
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  day_key date NOT NULL,
  awards integer NOT NULL CHECK (awards >= 0),
  last_award_at timestamptz NOT NULL,
  PRIMARY KEY (guild_id, discord_id)
);
CREATE TABLE IF NOT EXISTS ns_chat_awards (
  message_id text PRIMARY KEY,
  guild_id text NOT NULL REFERENCES ns_chat_settings(guild_id),
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE ns_chat_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_chat_settings_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_chat_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_chat_awards ENABLE ROW LEVEL SECURITY;

