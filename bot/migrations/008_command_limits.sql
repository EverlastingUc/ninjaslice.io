CREATE TABLE IF NOT EXISTS ns_command_limits (
  discord_id text PRIMARY KEY,
  attempts integer NOT NULL CHECK (attempts > 0 AND attempts <= 21),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS ns_command_limits_expiry_idx
  ON ns_command_limits(expires_at);
ALTER TABLE ns_command_limits ENABLE ROW LEVEL SECURITY;
