ALTER TABLE ns_players ADD COLUMN IF NOT EXISTS profile_background text;
ALTER TABLE ns_element_unlocks DROP CONSTRAINT IF EXISTS ns_element_unlocks_element_check;
ALTER TABLE ns_element_unlocks ADD CONSTRAINT ns_element_unlocks_element_check
  CHECK (element IN ('water','fire','electric','grass','ice','rock','flying','steel'));
ALTER TABLE ns_equipped_elements DROP CONSTRAINT IF EXISTS ns_equipped_elements_element_check;
ALTER TABLE ns_equipped_elements ADD CONSTRAINT ns_equipped_elements_element_check
  CHECK (element IN ('water','fire','electric','grass','ice','rock','flying','steel'));
ALTER TABLE ns_element_trials DROP CONSTRAINT IF EXISTS ns_element_trials_element_check;
ALTER TABLE ns_element_trials ADD CONSTRAINT ns_element_trials_element_check
  CHECK (element IN ('water','fire','electric','grass','ice','rock','flying','steel'));
ALTER TABLE ns_item_events DROP CONSTRAINT IF EXISTS ns_item_events_reason_check;
ALTER TABLE ns_item_events ADD CONSTRAINT ns_item_events_reason_check
  CHECK (reason IN ('purchase','use','reward','unlock'));
