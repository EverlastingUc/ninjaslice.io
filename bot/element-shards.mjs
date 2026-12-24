export const SHARD_ID = "element_shard";
export const WILD_SHARDS = 1;
export const DAILY_SHARDS = 3;
export async function shardBalance(c, id) {
  return (
    (
      await c.query(
        "SELECT quantity FROM ns_inventory WHERE discord_id=$1 AND item_id=$2 FOR UPDATE",
        [id, SHARD_ID],
      )
    ).rows[0]?.quantity ?? 0
  );
}
export async function changeShards(c, id, delta, reason) {
  const quantity = await shardBalance(c, id);
  if (quantity + delta < 0) throw new Error("Not enough Element Shards.");
  if (quantity + delta === 0) {
    await c.query(
      "DELETE FROM ns_inventory WHERE discord_id=$1 AND item_id=$2",
      [id, SHARD_ID],
    );
  } else {
    await c.query(
      "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ($1,$2,$3) ON CONFLICT(discord_id,item_id) DO UPDATE SET quantity=EXCLUDED.quantity",
      [id, SHARD_ID, quantity + delta],
    );
  }
  await c.query(
    "INSERT INTO ns_item_events(discord_id,item_id,quantity_delta,reason) VALUES ($1,$2,$3,$4)",
    [id, SHARD_ID, delta, reason],
  );
}
