import { lockPlayers, transaction } from "./db.mjs";
import { level } from "./game.mjs";
import { maxHpForLevel } from "./progression.mjs";
import { rankName } from "./rank-rules.mjs";
import {
  allRegions,
  elements,
  findPlace,
  legendary,
  recipes,
  regions,
  relic,
} from "./world-data.mjs";

export class WorldError extends Error {}

const protectedItems = new Set([
  ...elements.map(relic),
  "fairy_relic",
  "dark_relic",
  "dragons_tooth",
  "samurai_sword",
  "dragon_egg",
]);
export const isProtectedWorldItem = (id) => protectedItems.has(id);

async function quantity(c, id, item) {
  return (
    (
      await c.query(
        "SELECT quantity FROM ns_inventory WHERE discord_id=$1 AND item_id=$2",
        [id, item],
      )
    ).rows[0]?.quantity ?? 0
  );
}
async function change(c, id, item, delta, reason) {
  const current = await quantity(c, id, item);
  const next = current + delta;
  if (!Number.isInteger(delta) || next < 0 || next > 999)
    throw new WorldError("Insufficient items or inventory limit reached.");
  if (next === 0)
    await c.query(
      "DELETE FROM ns_inventory WHERE discord_id=$1 AND item_id=$2",
      [id, item],
    );
  else
    await c.query(
      "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ($1,$2,$3) ON CONFLICT(discord_id,item_id) DO UPDATE SET quantity=EXCLUDED.quantity",
      [id, item, next],
    );
  await c.query(
    "INSERT INTO ns_item_events(discord_id,item_id,quantity_delta,reason) VALUES ($1,$2,$3,$4)",
    [id, item, delta, reason],
  );
}
async function eventOpen(c, element) {
  return Boolean(
    (
      await c.query(
        "SELECT 1 FROM ns_world_events WHERE element=$1 AND ends_at>now()",
        [element],
      )
    ).rowCount,
  );
}
async function position(c, id) {
  const row = (
    await c.query(
      "SELECT w.place,p.village FROM ns_players p LEFT JOIN ns_world_position w USING(discord_id) WHERE p.discord_id=$1",
      [id],
    )
  ).rows[0];
  const fallback =
    row.village === "voltaris"
      ? "electric"
      : (Object.entries(regions).find(
          ([, r]) => r.name.toLowerCase() === row.village,
        )?.[0] ?? "water");
  return row.place
    ? findPlace(row.place)
    : findPlace(
        fallback +
          "_" +
          regions[fallback].places[0].toLowerCase().replaceAll(" ", "_"),
      );
}
async function idle(c, id) {
  if (
    (
      await c.query("SELECT 1 FROM ns_guardian_battles WHERE discord_id=$1", [
        id,
      ])
    ).rowCount
  )
    throw new WorldError("Finish or abandon your guardian battle first.");
}
export function guardianTurn(state, action) {
  if (
    !["strike", "sword", "guard", "tonic", "focus", "draught"].includes(
      action,
    ) ||
    state.hp <= 0 ||
    state.enemyHp <= 0
  )
    throw new WorldError("Invalid guardian action.");
  const s = structuredClone(state);
  let damage = 0;
  if (action === "strike")
    damage = s.kage ? 2500 : Math.min(2000, 100 + s.level * 40);
  if (action === "sword") {
    if (!s.sword || s.energy < 15)
      throw new WorldError("Sword requires a forged sword and 15 energy.");
    s.energy -= 15;
    damage = s.kage ? 12000 : Math.min(6000, 500 + s.level * 80);
  }
  if (action === "focus" || action === "guard")
    s.energy = Math.min(60, s.energy + 20);
  if (action === "draught") s.energy = Math.min(60, s.energy + 40);
  if (action === "tonic")
    s.hp = Math.min(
      s.playerMaxHp ?? 1000,
      s.hp +
        (s.hpScaleVersion === 2
          ? s.maxHp === 100000
            ? 50
            : 25
          : s.maxHp === 100000
            ? 500
            : 250),
    );
  s.enemyHp = Math.max(0, s.enemyHp - damage);
  s.turn++;
  const incoming = s.enemyHp
    ? Math.round(
        (s.maxHp === 100000
          ? s.enemyHp <= s.maxHp * 0.3
            ? 220
            : 160
          : s.enemyHp <= s.maxHp * 0.3
            ? 120
            : 80) * (action === "guard" ? 0.4 : 1),
      )
    : 0;
  const applied = s.hpScaleVersion === 2 ? Math.round(incoming / 10) : incoming;
  s.hp = Math.max(0, s.hp - applied);
  s.log = damage + " damage dealt. " + applied + " damage received.";
  return s;
}
export function createWorldStore(pool) {
  return {
    async map(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return {
          place: await position(c, id),
          events: (
            await c.query(
              "SELECT element,ends_at FROM ns_world_events WHERE ends_at>now() ORDER BY element",
            )
          ).rows,
        };
      });
    },
    async travel(id, placeId) {
      const place = findPlace(placeId);
      if (!place) throw new WorldError("Unknown place. Use /world map.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await idle(c, id);
        if (
          ["fairy", "dark"].includes(place.region) &&
          !(await eventOpen(c, place.region))
        )
          throw new WorldError("This legendary event is closed.");
        await c.query(
          "INSERT INTO ns_world_position(discord_id,place) VALUES ($1,$2) ON CONFLICT(discord_id) DO UPDATE SET place=EXCLUDED.place",
          [id, place.id],
        );
        return place;
      });
    },
    async gather(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await idle(c, id);
        const p = await position(c, id);
        let item = regions[p?.region]?.resource;
        if (p?.region === "dragon") {
          item = {
            dragon_ruins_stone_altar: "stone_ore",
            dragon_ruins_ember_brazier: "ember_core",
            dragon_ruins_healing_falls: "tide_crystal",
            dragon_ruins_verdant_garden: "verdant_sprig",
            dragon_ruins_thunder_pillar: "storm_charge",
            dragon_ruins_frost_spring: "frost_crystal",
            dragon_ruins_wind_arch: "wind_feather",
            dragon_ruins_iron_forge: "steel_ore",
          }[p.id];
          if (p.id === "dragon_ruins_old_temple") {
            if (!(await eventOpen(c, "dragon")))
              throw new WorldError("The temple seal is closed.");
            item = "dragons_tooth";
            if (await quantity(c, id, item))
              throw new WorldError("You already have Dragon's Tooth.");
          }
        }
        if (!item) throw new WorldError("There is no material to gather here.");
        const key = p.region === "dragon" ? p.id : p.region;
        const cooldown = await c.query(
          "SELECT 1 FROM ns_world_gather WHERE discord_id=$1 AND place=$2 AND ready_at>now()",
          [id, key],
        );
        if (cooldown.rowCount)
          throw new WorldError("This resource is on a one-hour cooldown.");
        await change(c, id, item, 1, "reward");
        await c.query(
          "INSERT INTO ns_world_gather(discord_id,place,ready_at) VALUES ($1,$2,now()+interval '1 hour') ON CONFLICT(discord_id,place) DO UPDATE SET ready_at=EXCLUDED.ready_at",
          [id, key],
        );
        return item;
      });
    },
    async craft(id, step) {
      const recipe = Object.hasOwn(recipes, step) ? recipes[step] : null;
      if (!recipe) throw new WorldError("Unknown forging step.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await idle(c, id);
        if ((await position(c, id))?.id !== recipe.place)
          throw new WorldError(
            "Travel to the required forging location first.",
          );
        for (const [item, count] of Object.entries(recipe.input))
          if ((await quantity(c, id, item)) < count)
            throw new WorldError("Missing forging materials.");
        for (const [item, count] of Object.entries(recipe.input))
          await change(c, id, item, -count, "use");
        await change(c, id, recipe.output, 1, "reward");
        return recipe.output;
      });
    },
    async dragonEventStatus() {
      return (
        (
          await pool.query(
            "SELECT ends_at FROM ns_world_events WHERE element='dragon' AND ends_at>now()",
          )
        ).rows[0]?.ends_at ?? null
      );
    },
    async spawnDragon(adminId, hours = 1) {
      if (
        !process.env.NINJA_EVENT_ADMIN_ID ||
        adminId !== process.env.NINJA_EVENT_ADMIN_ID
      )
        throw new WorldError(
          "Only the configured event owner can manage events.",
        );
      if (!Number.isInteger(hours) || hours < 1 || hours > 168)
        throw new WorldError("Choose a duration between 1 and 168 hours.");
      const r = await pool.query(
        "INSERT INTO ns_world_events(element,ends_at) VALUES ('dragon',now()+$1*interval '1 hour') ON CONFLICT(element) DO UPDATE SET ends_at=EXCLUDED.ends_at WHERE ns_world_events.ends_at<=now() RETURNING ends_at",
        [hours],
      );
      if (!r.rowCount)
        throw new WorldError("The Dragon event is already open.");
      return r.rows[0].ends_at;
    },
    async event(adminId, element, hours) {
      if (
        !process.env.NINJA_EVENT_ADMIN_ID ||
        adminId !== process.env.NINJA_EVENT_ADMIN_ID
      )
        throw new WorldError(
          "Only the configured event owner can manage events.",
        );
      if (
        !Object.hasOwn(legendary, element) ||
        !Number.isInteger(hours) ||
        hours < 0 ||
        hours > 168
      )
        throw new WorldError("Choose a legendary element and 0–168 hours.");
      if (!hours) {
        return transaction(pool, async (c) => {
          await c.query("DELETE FROM ns_world_events WHERE element=$1", [
            element,
          ]);
          return null;
        });
      }
      return transaction(pool, async (c) => {
        const end = (
          await c.query(
            "INSERT INTO ns_world_events(element,ends_at) VALUES ($1,now()+$2*interval '1 hour') ON CONFLICT(element) DO UPDATE SET ends_at=EXCLUDED.ends_at RETURNING ends_at",
            [element, hours],
          )
        ).rows[0].ends_at;
        return end;
      });
    },
    async masterLocation(id, element) {
      if (!elements.includes(element)) throw new WorldError("Unknown Master.");
      const p = await position(pool, id);
      const dojo =
        element +
        "_" +
        regions[element].places[2].toLowerCase().replaceAll(" ", "_");
      if (p?.id !== dojo)
        throw new WorldError(
          "Travel to " + regions[element].places[2] + " first.",
        );
      return true;
    },
    async challenge(id, element) {
      if (!Object.hasOwn(allRegions, element))
        throw new WorldError("Unknown guardian.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await idle(c, id);
        const busy = await c.query(
          "SELECT 1 FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status IN ('active','pending') AND (expires_at>now() OR state->>'mode'='ranked') LIMIT 1",
          [id],
        );
        if (busy.rowCount)
          throw new WorldError("Finish your active battle first.");
        const p = await position(c, id);
        const expected =
          element === "dragon"
            ? "dragon_ruins_dragon_shrine"
            : element === "fairy"
              ? "fairy_fairy_sanctuary"
              : element === "dark"
                ? "dark_eclipse_sanctum"
                : element +
                  "_" +
                  regions[element].places[2].toLowerCase().replaceAll(" ", "_");
        if (p?.id !== expected)
          throw new WorldError("Travel to this guardian's sanctuary first.");
        if (Object.hasOwn(legendary, element) && !(await eventOpen(c, element)))
          throw new WorldError("This legendary event is closed.");
        const reward =
          element === "dragon"
            ? "dragon_egg"
            : element === "fairy" || element === "dark"
              ? element + "_relic"
              : relic(element);
        if (await quantity(c, id, reward))
          throw new WorldError("You already own this guardian's reward.");
        const player = (
          await c.query("SELECT xp FROM ns_players WHERE discord_id=$1", [id])
        ).rows[0];
        const rank = (
          await c.query(
            "SELECT rating,matches FROM ns_rankings WHERE discord_id=$1",
            [id],
          )
        ).rows[0];
        const kage = rank && rankName(rank.rating, rank.matches) === "Kage";
        const sword = Boolean(await quantity(c, id, "samurai_sword"));
        if (element === "dragon") {
          if (!kage || !sword)
            throw new WorldError(
              "Dragon requires Kage rank and a Samurai Sword.",
            );
          for (const item of [
            ...elements.map(relic),
            "fairy_relic",
            "dark_relic",
            "dragons_tooth",
          ])
            if (!(await quantity(c, id, item)))
              throw new WorldError("Missing ritual relic: " + item);
          if (
            (await quantity(c, id, "field_tonic")) < 5 ||
            (await quantity(c, id, "focus_draught")) < 2
          )
            throw new WorldError(
              "Bring at least 5 Field Tonics and 2 Focus Draughts.",
            );
        }
        const maxHp =
          element === "dragon"
            ? 100000
            : Object.hasOwn(legendary, element)
              ? 15000
              : 3000;
        const playerLevel = level(player.xp);
        const playerMaxHp = maxHpForLevel(playerLevel);
        const state = {
          hp: playerMaxHp,
          playerMaxHp,
          hpScaleVersion: 2,
          enemyHp: maxHp,
          maxHp,
          guardianLevel:
            element === "dragon"
              ? 100000
              : Object.hasOwn(legendary, element)
                ? 10000
                : 1000,
          rarity: element === "dragon" ? "Mythical" : "Legendary",
          energy: 60,
          turn: 0,
          level: playerLevel,
          kage: Boolean(kage),
          sword,
          log: "Guardian challenge started.",
          reward,
        };
        await c.query(
          "INSERT INTO ns_guardian_battles(discord_id,guardian,state) VALUES ($1,$2,$3)",
          [id, element, state],
        );
        return { element, state };
      });
    },
    async act(id, turn, action) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const battle = (
          await c.query(
            "SELECT * FROM ns_guardian_battles WHERE discord_id=$1 FOR UPDATE",
            [id],
          )
        ).rows[0];
        if (!battle || battle.state.turn !== turn)
          throw new WorldError("This guardian action is stale.");
        if (
          Object.hasOwn(legendary, battle.guardian) &&
          !(await eventOpen(c, battle.guardian))
        )
          throw new WorldError("The event has ended. Abandon this challenge.");
        if (action === "draught") {
          if (battle.state.energy >= 60)
            throw new WorldError("Energy is already full.");
          await change(c, id, "focus_draught", -1, "use");
        }
        if (action === "tonic") {
          if (battle.state.hp >= (battle.state.playerMaxHp ?? 1000))
            throw new WorldError("HP is already full.");
          await change(c, id, "field_tonic", -1, "use");
        }
        const state = guardianTurn(battle.state, action);
        const finished = state.hp === 0 || state.enemyHp === 0;
        if (state.enemyHp === 0) {
          await change(c, id, state.reward, 1, "reward");
          if (Object.hasOwn(legendary, battle.guardian))
            await c.query(
              "INSERT INTO ns_element_unlocks(discord_id,element) VALUES ($1,$2) ON CONFLICT DO NOTHING",
              [id, battle.guardian],
            );
          if (battle.guardian === "dragon")
            await c.query(
              "INSERT INTO ns_world_pets(discord_id) VALUES ($1) ON CONFLICT DO NOTHING",
              [id],
            );
        }
        if (finished)
          await c.query("DELETE FROM ns_guardian_battles WHERE discord_id=$1", [
            id,
          ]);
        else
          await c.query(
            "UPDATE ns_guardian_battles SET state=$2,updated_at=now() WHERE discord_id=$1",
            [id, state],
          );
        return { element: battle.guardian, state, finished };
      });
    },
    async pet(id, equipped = null) {
      if (equipped !== null && typeof equipped !== "boolean")
        throw new WorldError("Invalid pet setting.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        if (!(await quantity(c, id, "dragon_egg")))
          throw new WorldError("You have not bonded a Mythical Dragon.");
        const row = (
          await c.query(
            "SELECT equipped FROM ns_world_pets WHERE discord_id=$1",
            [id],
          )
        ).rows[0];
        if (equipped !== null) {
          await c.query(
            "INSERT INTO ns_world_pets(discord_id,equipped) VALUES ($1,$2) ON CONFLICT(discord_id) DO UPDATE SET equipped=EXCLUDED.equipped",
            [id, equipped],
          );
          return equipped;
        }
        return row?.equipped ?? false;
      });
    },
    async status(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return (
          (
            await c.query(
              "SELECT guardian AS element,state FROM ns_guardian_battles WHERE discord_id=$1",
              [id],
            )
          ).rows[0] ?? null
        );
      });
    },
    async abandon(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return Boolean(
          (
            await c.query(
              "DELETE FROM ns_guardian_battles WHERE discord_id=$1",
              [id],
            )
          ).rowCount,
        );
      });
    },
  };
}
