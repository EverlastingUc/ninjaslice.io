import { transaction, lockPlayers, grant } from "./db.mjs";
import { resolveItem } from "./game.mjs";
import { items } from "./quests.mjs";
export const shopItems = Object.freeze([
  { id: "field_tonic", price: 15 },
  { id: "focus_draught", price: 20 },
]);
export const MAX_PURCHASE = 20;
export const MAX_STACK = 999;
export function shopItem(id) {
  return shopItems.find((item) => item.id === id) ?? null;
}
export function purchaseCost(id, quantity) {
  const item = shopItem(id);
  if (
    !item ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_PURCHASE
  )
    throw new Error("Invalid purchase.");
  return item.price * quantity;
}
async function itemEvent(c, id, item, delta, reason) {
  await c.query(
    "INSERT INTO ns_item_events(discord_id,item_id,quantity_delta,reason) VALUES ($1,$2,$3,$4)",
    [id, item, delta, reason],
  );
}
export function createShopStore(pool) {
  return {
    async buy(id, itemId, quantity) {
      const cost = purchaseCost(itemId, quantity);
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const player = await c.query(
          "SELECT coins FROM ns_players WHERE discord_id=$1",
          [id],
        );
        if (BigInt(player.rows[0].coins) < BigInt(cost))
          throw new Error("Not enough Ninja Coins.");
        const stack = await c.query(
          "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ($1,$2,$3) ON CONFLICT (discord_id,item_id) DO UPDATE SET quantity=ns_inventory.quantity+EXCLUDED.quantity WHERE ns_inventory.quantity+EXCLUDED.quantity <= $4 RETURNING quantity",
          [id, itemId, quantity, MAX_STACK],
        );
        if (!stack.rowCount) throw new Error("Inventory stack limit reached.");
        await grant(c, id, 0, -cost, "purchase:" + itemId + ":" + quantity);
        await itemEvent(c, id, itemId, quantity, "purchase");
        return { cost, quantity, name: items[itemId].name };
      });
    },
    async use(id, itemId) {
      if (!shopItem(itemId)) throw new Error("This item cannot be used.");
      return transaction(pool, async (c) => {
        // Battle first, then player, matching the existing battle resolution lock order.
        const battle = await c.query(
          "SELECT * FROM ns_battles WHERE p1=$1 AND status='active' AND expires_at > now() AND state->>'kind'='wild' ORDER BY created_at DESC LIMIT 1 FOR UPDATE",
          [id],
        );
        const b = battle.rows[0];
        if (!b) throw new Error("Start a wild battle before using an item.");
        await lockPlayers(c, [id]);
        const inventory = await c.query(
          "SELECT quantity FROM ns_inventory WHERE discord_id=$1 AND item_id=$2 FOR UPDATE",
          [id, itemId],
        );
        const qty = inventory.rows[0]?.quantity ?? 0;
        if (qty < 1) throw new Error("You do not own this item.");
        const state = resolveItem(b.state, itemId);
        if (qty === 1)
          await c.query(
            "DELETE FROM ns_inventory WHERE discord_id=$1 AND item_id=$2",
            [id, itemId],
          );
        else
          await c.query(
            "UPDATE ns_inventory SET quantity=quantity-1 WHERE discord_id=$1 AND item_id=$2",
            [id, itemId],
          );
        await itemEvent(c, id, itemId, -1, "use");
        const status = state.hp[0] <= 0 ? "complete" : "active";
        await c.query("UPDATE ns_battles SET state=$2,status=$3 WHERE id=$1", [
          b.id,
          state,
          status,
        ]);
        return { ...b, state, status };
      });
    },
  };
}
