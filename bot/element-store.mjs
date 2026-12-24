import { legendary } from "./world-data.mjs";
import { changeShards, shardBalance } from "./element-shards.mjs";
import { advanceQuests } from "./quests.mjs";
import { randomUUID } from "node:crypto";
import { transaction, lockPlayers } from "./db.mjs";
import {
  eligibleTrial,
  ELEMENT_SHARD_COST,
  elementId,
  starterElement,
  newTrial,
  trialTurn,
} from "./elements.mjs";

async function player(c, id) {
  const r = await c.query("SELECT * FROM ns_players WHERE discord_id=$1", [id]);
  return r.rows[0];
}
async function unlocks(c, id) {
  return (
    await c.query(
      "SELECT element FROM ns_element_unlocks WHERE discord_id=$1 ORDER BY element",
      [id],
    )
  ).rows.map((r) => r.element);
}
async function expire(c, id) {
  await c.query(
    "UPDATE ns_element_trials SET status='abandoned' WHERE discord_id=$1 AND status='active' AND expires_at<=now()",
    [id],
  );
}
async function active(c, id) {
  return (
    (
      await c.query(
        "SELECT * FROM ns_element_trials WHERE discord_id=$1 AND status='active' AND expires_at>now()",
        [id],
      )
    ).rows[0] ?? null
  );
}
export function createElementStore(pool) {
  return {
    async status(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await expire(c, id);
        const p = await player(c, id);
        const equipped =
          (
            await c.query(
              "SELECT element FROM ns_equipped_elements WHERE discord_id=$1",
              [id],
            )
          ).rows[0]?.element ?? starterElement(p.village);
        return {
          starter: starterElement(p.village),
          unlocked: await unlocks(c, id),
          equipped,
          trial: await active(c, id),
          shards: await shardBalance(c, id),
        };
      });
    },
    async start(id, element) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await expire(c, id);
        if (await active(c, id))
          throw new Error("Finish or abandon your active trial first.");
        eligibleTrial(await player(c, id), element, await unlocks(c, id));
        if ((await shardBalance(c, id)) < ELEMENT_SHARD_COST)
          throw new Error("Not enough Element Shards.");
        const state = newTrial(element);
        const r = await c.query(
          "INSERT INTO ns_element_trials(id,discord_id,element,state,status) VALUES ($1,$2,$3,$4,'active') RETURNING *",
          [randomUUID(), id, element, state],
        );
        return r.rows[0];
      });
    },
    async act(id, trialId, version, action) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await expire(c, id);
        const t = await active(c, id);
        if (!t || t.id !== trialId || t.state.turns !== version)
          throw new Error("This trial button is unavailable or stale.");
        const state = trialTurn(t.state, action);
        if (state.status === "won") {
          await changeShards(c, id, -ELEMENT_SHARD_COST, "unlock");
          await advanceQuests(c, id, "element_unlock");
          await c.query(
            "INSERT INTO ns_element_unlocks(discord_id,element) VALUES ($1,$2) ON CONFLICT DO NOTHING",
            [id, t.element],
          );
        }
        await c.query(
          "UPDATE ns_element_trials SET state=$2,status=$3 WHERE id=$1",
          [t.id, state, state.status],
        );
        return { ...t, state, status: state.status };
      });
    },
    async abandon(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await expire(c, id);
        return (
          (
            await c.query(
              "UPDATE ns_element_trials SET status='abandoned' WHERE discord_id=$1 AND status='active'",
              [id],
            )
          ).rowCount > 0
        );
      });
    },
    async unlock(id, element) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await expire(c, id);
        if (await active(c, id))
          throw new Error("Finish or abandon your active trial first.");
        eligibleTrial(await player(c, id), element, await unlocks(c, id));
        await changeShards(c, id, -ELEMENT_SHARD_COST, "unlock");
        await c.query(
          "INSERT INTO ns_element_unlocks(discord_id,element) VALUES ($1,$2)",
          [id, element],
        );
        await advanceQuests(c, id, "element_unlock");
        return element;
      });
    },
    async equip(id, element) {
      if (!elementId(element) && !Object.hasOwn(legendary, element))
        throw new Error("Unknown element.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const p = await player(c, id);
        if (
          starterElement(p.village) !== element &&
          !(await unlocks(c, id)).includes(element)
        )
          throw new Error("Element is locked.");
        await c.query(
          "INSERT INTO ns_equipped_elements(discord_id,element) VALUES ($1,$2) ON CONFLICT(discord_id) DO UPDATE SET element=EXCLUDED.element",
          [id, element],
        );
        return element;
      });
    },
  };
}
