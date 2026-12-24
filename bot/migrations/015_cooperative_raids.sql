CREATE TABLE ns_raids (
  id uuid PRIMARY KEY,
  guild_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('active','won','expired')),
  hp integer NOT NULL CHECK (hp BETWEEN 0 AND 100000),
  phase integer NOT NULL CHECK (phase BETWEEN 1 AND 3),
  revision bigint NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ns_raids_active_guild ON ns_raids(guild_id) WHERE status='active';
CREATE TABLE ns_raid_members (
  raid_id uuid NOT NULL REFERENCES ns_raids(id),
  discord_id text NOT NULL REFERENCES ns_players(discord_id),
  hp integer NOT NULL DEFAULT 100 CHECK (hp BETWEEN 0 AND 100),
  energy integer NOT NULL DEFAULT 30 CHECK (energy BETWEEN 0 AND 30),
  damage integer NOT NULL DEFAULT 0 CHECK (damage >= 0),
  actions integer NOT NULL DEFAULT 0 CHECK (actions >= 0),
  heavy_ready integer NOT NULL DEFAULT 0,
  next_action_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz,
  claimed_at timestamptz,
  PRIMARY KEY (raid_id,discord_id)
);
CREATE INDEX ns_raid_members_player ON ns_raid_members(discord_id);
CREATE TABLE ns_raid_actions (
  request_id text PRIMARY KEY,
  raid_id uuid NOT NULL,
  discord_id text NOT NULL,
  action text NOT NULL,
  damage integer NOT NULL,
  received integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (raid_id,discord_id) REFERENCES ns_raid_members(raid_id,discord_id) ON DELETE CASCADE
);
ALTER TABLE ns_raids ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_raid_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE ns_raid_actions ENABLE ROW LEVEL SECURITY;
-- Enrollment receipts survive account deletion until the raid ends, preventing re-entry.
CREATE TABLE ns_raid_enrollments (
  raid_id uuid NOT NULL REFERENCES ns_raids(id),
  discord_id text NOT NULL,
  PRIMARY KEY (raid_id,discord_id)
);
ALTER TABLE ns_raid_enrollments ENABLE ROW LEVEL SECURITY;
