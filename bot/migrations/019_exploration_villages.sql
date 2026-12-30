ALTER TABLE ns_exploration DROP CONSTRAINT IF EXISTS ns_exploration_village_check;
ALTER TABLE ns_exploration ADD CONSTRAINT ns_exploration_village_check
  CHECK (village IN ('aquamarine','flamecrest','voltaris','verdantia','frostheim','stonehaven','cloudspire','ironhold'));
