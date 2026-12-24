import { lockPlayers, transaction } from "./db.mjs";

export const crops = Object.freeze({
  healing_herb: { name: "Healing Herb", hours: 4, item: "field_tonic" },
  focus_root: { name: "Focus Root", hours: 8, item: "focus_draught" },
});

export function validSlot(slot) {
  return Number.isInteger(slot) && slot >= 1 && slot <= 2;
}

export function createFarmStore(pool) {
  return {
    async status(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return (
          await c.query(
            "SELECT s.slot,p.crop,p.ready_at AS planted_ready,f.ready_at AS next_plant_at FROM generate_series(1,2) s(slot) LEFT JOIN ns_farm_plots p ON p.discord_id=$1 AND p.slot=s.slot LEFT JOIN ns_farm_cooldowns f ON f.discord_id=$1 AND f.slot=s.slot ORDER BY s.slot",
            [id],
          )
        ).rows;
      });
    },
    async plant(id, slot, crop) {
      if (!validSlot(slot) || !Object.hasOwn(crops, crop))
        throw new Error("Invalid farm slot or crop.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const occupied = await c.query(
          "SELECT 1 FROM ns_farm_plots WHERE discord_id=$1 AND slot=$2",
          [id, slot],
        );
        if (occupied.rowCount) throw new Error("This plot already has a crop.");
        const cooldown = await c.query(
          "SELECT 1 FROM ns_farm_cooldowns WHERE discord_id=$1 AND slot=$2 AND ready_at>now()",
          [id, slot],
        );
        if (cooldown.rowCount)
          throw new Error("This plot is still on cooldown.");
        const plot = (
          await c.query(
            "INSERT INTO ns_farm_plots(discord_id,slot,crop,ready_at) VALUES ($1,$2,$3,now()+$4*interval '1 hour') RETURNING *",
            [id, slot, crop, crops[crop].hours],
          )
        ).rows[0];
        await c.query(
          "INSERT INTO ns_farm_cooldowns(discord_id,slot,ready_at) VALUES ($1,$2,$3) ON CONFLICT(discord_id,slot) DO UPDATE SET ready_at=EXCLUDED.ready_at",
          [id, slot, plot.ready_at],
        );
        return plot;
      });
    },
    async harvest(id, slot) {
      if (!validSlot(slot)) throw new Error("Invalid farm slot.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const plot = (
          await c.query(
            "SELECT crop,ready_at<=now() AS ready FROM ns_farm_plots WHERE discord_id=$1 AND slot=$2 FOR UPDATE",
            [id, slot],
          )
        ).rows[0];
        if (!plot || !plot.ready || !crops[plot.crop])
          throw new Error("This plot is empty or not ready.");
        const item = crops[plot.crop].item;
        const added = await c.query(
          "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ($1,$2,1) ON CONFLICT(discord_id,item_id) DO UPDATE SET quantity=ns_inventory.quantity+1 WHERE ns_inventory.quantity<999 RETURNING quantity",
          [id, item],
        );
        if (!added.rowCount) throw new Error("Inventory stack limit reached.");
        await c.query(
          "INSERT INTO ns_item_events(discord_id,item_id,quantity_delta,reason) VALUES ($1,$2,1,'reward')",
          [id, item],
        );
        await c.query(
          "DELETE FROM ns_farm_plots WHERE discord_id=$1 AND slot=$2",
          [id, slot],
        );
        return item;
      });
    },
  };
}
