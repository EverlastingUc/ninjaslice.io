ALTER TABLE ns_players ADD COLUMN IF NOT EXISTS display_name text
  CHECK (display_name IS NULL OR char_length(display_name) BETWEEN 2 AND 32);
ALTER TABLE ns_players ADD COLUMN IF NOT EXISTS starter_id text
  CHECK (starter_id IS NULL OR starter_id IN ('tidefin_drake','ashwing_raptor','mossfang_lynx','volt_hare'));
