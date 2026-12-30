ALTER TABLE ns_players ADD COLUMN IF NOT EXISTS starter_transformed boolean NOT NULL DEFAULT false;
UPDATE ns_players SET starter_id = CASE village
  WHEN 'aquamarine' THEN 'tidefin_drake'
  WHEN 'flamecrest' THEN 'ashwing_raptor'
  WHEN 'verdantia' THEN 'mossfang_lynx'
  WHEN 'voltaris' THEN 'volt_hare'
  ELSE starter_id END
WHERE starter_id IS NULL OR starter_id IN ('tidefin_drake','ashwing_raptor','mossfang_lynx','volt_hare');
