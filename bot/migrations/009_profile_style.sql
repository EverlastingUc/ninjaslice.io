ALTER TABLE ns_players
  ADD COLUMN IF NOT EXISTS profile_title text,
  ADD COLUMN IF NOT EXISTS profile_color text,
  ADD COLUMN IF NOT EXISTS profile_motto text;
