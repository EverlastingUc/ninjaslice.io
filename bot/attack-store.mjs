import { transaction, lockPlayers } from "./db.mjs";
import { changeShards } from "./element-shards.mjs";
import { equippedElements } from "./elements.mjs";
import { movesFor } from "./moves.mjs";
import { levelInfo } from "./progression.mjs";
import { attackUpgradeCost } from "./attack-levels.mjs";
export async function attackLevels(c, id) {
  const r = await c.query(
    "SELECT move_id,level FROM ns_attack_levels WHERE discord_id=$1",
    [id],
  );
  return Object.fromEntries(r.rows.map((row) => [row.move_id, row.level]));
}
export function createAttackStore(pool) {
  return {
    levels: (id) => attackLevels(pool, id),
    async upgrade(id, moveId) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const player = (
          await c.query("SELECT xp FROM ns_players WHERE discord_id=$1", [id])
        ).rows[0];
        const [element] = await equippedElements(c, [id]);
        const move = movesFor(element, 4, levelInfo(player.xp).level).find(
          (m) => m.id === moveId && m.damage > 0,
        );
        if (!move)
          throw new Error(
            "Choose an unlocked damaging move of your equipped element.",
          );
        const current = (await attackLevels(c, id))[moveId] ?? 1;
        const cost = attackUpgradeCost(current);
        if (cost === null)
          throw new Error("Attack is already at maximum level.");
        await changeShards(c, id, -cost, "upgrade");
        await c.query(
          "INSERT INTO ns_attack_levels(discord_id,move_id,level) VALUES ($1,$2,$3) ON CONFLICT(discord_id,move_id) DO UPDATE SET level=EXCLUDED.level",
          [id, moveId, current + 1],
        );
        return { name: move.name, level: current + 1, cost };
      });
    },
  };
}
