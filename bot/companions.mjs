import { companions } from "./encounters.mjs";
import { lockPlayers, transaction } from "./db.mjs";
export const companionEffects = Object.freeze({
  Aiko: { shield: 4, energy: 0 },
  Mira: { shield: 0, energy: 5 },
  Sora: { shield: 2, energy: 3 },
  Ren: { shield: 4, energy: 0 },
  Kai: { shield: 0, energy: 5 },
  Hayato: { shield: 5, energy: 0 },
});
export const companionNames = Object.keys(companionEffects);
export function applyCompanion(state, name) {
  const effect = companionEffects[name];
  if (!effect || state.kind !== "wild") return;
  state.effects = {
    shield: [effect.shield, 0],
    burn: [0, 0],
    charge: [false, false],
  };
  state.energy[0] = Math.min(35, state.energy[0] + effect.energy);
  state.companion = name;
}
export function createCompanionStore(pool) {
  return {
    async status(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return (
          await c.query(
            "SELECT p.wins, c.name FROM ns_players p LEFT JOIN ns_companions c USING(discord_id) WHERE p.discord_id=$1",
            [id],
          )
        ).rows[0];
      });
    },
    async equip(id, name) {
      if (
        !companionNames.includes(name) ||
        !Object.values(companions).some((g) => Object.hasOwn(g, name))
      )
        throw new Error("Unknown companion.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const p = (
          await c.query("SELECT wins FROM ns_players WHERE discord_id=$1", [id])
        ).rows[0];
        if (p.wins < 3)
          throw new Error("Win three battles to recruit a companion.");
        await c.query(
          "INSERT INTO ns_companions(discord_id,name) VALUES ($1,$2) ON CONFLICT(discord_id) DO UPDATE SET name=EXCLUDED.name",
          [id, name],
        );
        return name;
      });
    },
  };
}
