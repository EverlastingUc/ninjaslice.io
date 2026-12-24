-- Preserve each existing level and its percentage progress on the new curve.
-- Record the adjustment in the XP ledger.
WITH old AS (
  SELECT discord_id, xp, floor(xp::numeric / 100) + 1 AS lvl
  FROM ns_players
), converted AS (
  SELECT discord_id, xp,
    (50 * lvl * (lvl - 1) + mod(xp::numeric, 100) * lvl)::bigint AS new_xp
  FROM old
), changed AS (
  UPDATE ns_players p SET xp = c.new_xp
  FROM converted c WHERE p.discord_id = c.discord_id AND p.xp <> c.new_xp
  RETURNING p.discord_id, c.new_xp - c.xp AS delta
)
INSERT INTO ns_ledger(discord_id,xp_delta,coin_delta,reason)
SELECT discord_id,delta,0,'progression:curve-v2' FROM changed;
