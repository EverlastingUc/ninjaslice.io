export async function hasActiveRaid(c, ids) {
  return Boolean(
    (
      await c.query(
        "SELECT 1 FROM ns_raid_members m JOIN ns_raids r ON r.id=m.raid_id WHERE m.discord_id=ANY($1::text[]) AND m.left_at IS NULL AND r.status='active' AND r.expires_at>now() LIMIT 1",
        [ids],
      )
    ).rowCount,
  );
}
