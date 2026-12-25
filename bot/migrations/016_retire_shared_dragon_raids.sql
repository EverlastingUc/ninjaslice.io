-- Preserve historical records and granted rewards. New Dragon encounters are solo.
UPDATE ns_raids SET status='expired' WHERE status='active';
