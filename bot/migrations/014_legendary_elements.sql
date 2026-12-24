ALTER TABLE ns_element_unlocks DROP CONSTRAINT IF EXISTS ns_element_unlocks_element_check;
ALTER TABLE ns_element_unlocks ADD CONSTRAINT ns_element_unlocks_element_check
  CHECK (element IN ('water','fire','grass','electric','ice','rock','flying','steel','fairy','dark','dragon'));
ALTER TABLE ns_equipped_elements DROP CONSTRAINT IF EXISTS ns_equipped_elements_element_check;
ALTER TABLE ns_equipped_elements ADD CONSTRAINT ns_equipped_elements_element_check
  CHECK (element IN ('water','fire','grass','electric','ice','rock','flying','steel','fairy','dark','dragon'));
