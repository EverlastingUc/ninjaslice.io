import { pickWild, wildRoster } from "./wild-roster.mjs";
import { starterProgress, starterMultiplier } from "./starters.mjs";
import { findPlace } from "./world-data.mjs";
import { validJourney } from "./onboarding.mjs";
import { setTimeout as delay } from "node:timers/promises";
import { startEnemyAI } from "./enemy-ai.mjs";
import { changeShards, WILD_SHARDS, DAILY_SHARDS } from "./element-shards.mjs";
import { levelInfo, maxHpForLevel } from "./progression.mjs";
import { applyCompanion } from "./companions.mjs";
import { encounter } from "./encounters.mjs";
import { enableMoves } from "./moves.mjs";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { newBattle, resolveTurn, rewardPeriod, validSetup } from "./game.mjs";
import { advanceQuests } from "./quests.mjs";
import { equippedElements, skillName } from "./elements.mjs";
import { applyRankResult } from "./rank-rules.mjs";
export function createPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  return new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000,
  });
}
// Retry only explicit PostgreSQL transaction aborts. An ambiguous connection
// failure during COMMIT must never be retried automatically.
export async function transaction(pool, fn) {
  for (let attempt = 0; ; attempt++) {
    const c = await pool.connect();
    let retry = false;
    try {
      await c.query("BEGIN");
      const result = await fn(c);
      await c.query("COMMIT");
      return result;
    } catch (error) {
      try {
        await c.query("ROLLBACK");
      } catch {
        /* Preserve the original error. */
      }
      if (attempt < 2 && ["40P01", "40001"].includes(error?.code)) retry = true;
      else throw error;
    } finally {
      c.release();
    }
    if (retry) await delay(10 * (attempt + 1));
  }
}
export async function lockPlayers(c, ids) {
  const unique = [...new Set(ids)].sort();
  const r = await c.query(
    "SELECT discord_id FROM ns_players WHERE discord_id = ANY($1::text[]) ORDER BY discord_id FOR UPDATE",
    [unique],
  );
  if (r.rowCount !== unique.length)
    throw new Error("Create a NinjaSlice profile with /start first.");
}
export async function snapshotBattlePortraits(c, ids, state) {
  const rows = (
    await c.query(
      "SELECT discord_id,fighter,display_name,village,xp,starter_transformed FROM ns_players WHERE discord_id=ANY($1::text[])",
      [ids],
    )
  ).rows;
  const players = ids.map((id) => rows.find((row) => row.discord_id === id));
  const upgrades = (
    await c.query(
      "SELECT discord_id,move_id,level FROM ns_attack_levels WHERE discord_id=ANY($1::text[])",
      [ids],
    )
  ).rows;
  state.attackLevels = ids.map((id) =>
    Object.fromEntries(
      upgrades
        .filter((row) => row.discord_id === id)
        .map((row) => [row.move_id, row.level]),
    ),
  );
  state.names = players.map((p) => p?.display_name ?? p?.fighter ?? "Ninja");
  state.levels = players.map((p) => levelInfo(p?.xp ?? 0).level);
  state.combatScaleVersion = 1;
  state.starterMultipliers = players.map((p) => (p ? starterMultiplier(p) : 1));
  state.maxHp ??= [100, state.kind === "wild" ? 60 : 100];
  for (let i = 0; i < players.length; i++) {
    state.maxHp[i] = maxHpForLevel(state.levels[i]);
    state.hp[i] = state.maxHp[i];
  }
  if (!state.encounterVillage) state.encounterVillage = players[0]?.village;
}
export async function grant(c, id, xp, coins, reason) {
  await c.query(
    "UPDATE ns_players SET xp=xp+$2, coins=coins+$3 WHERE discord_id=$1",
    [id, xp, coins],
  );
  await c.query(
    "INSERT INTO ns_ledger(discord_id,xp_delta,coin_delta,reason) VALUES ($1,$2,$3,$4)",
    [id, xp, coins, reason],
  );
}
export async function settleBattle(c, b, state) {
  const id = b.id;
  const winner = state.hp[0] <= 0 ? b.p2 : state.hp[1] <= 0 ? b.p1 : null;
  const ended = state.hp.some((h) => h <= 0);
  if (ended && winner) {
    if (b.state.kind === "wild" && state.encounterVillage) {
      await c.query(
        "INSERT INTO ns_exploration(discord_id,village,wins) VALUES ($1,$2,1) ON CONFLICT(discord_id,village) DO UPDATE SET wins=ns_exploration.wins+1",
        [winner, state.encounterVillage],
      );
    }
    await lockPlayers(c, b.state.mode === "ranked" ? [b.p1, b.p2] : [winner]);
    if (b.state.mode === "ranked") {
      const result = await applyRankResult(c, b, winner);
      state.log += " Ranked rating: +" + result.delta + " for the winner.";
    }
    await grant(c, winner, 30, 10, "battle:" + id);
    if (b.state.kind === "wild")
      await changeShards(c, winner, WILD_SHARDS, "reward");
    await advanceQuests(
      c,
      winner,
      b.state.kind === "wild" ? "wild_win" : "duel_win",
    );
    await c.query("UPDATE ns_players SET wins=wins+1 WHERE discord_id=$1", [
      winner,
    ]);
  }
  const status = ended ? "complete" : "active";
  await c.query("UPDATE ns_battles SET state=$2,status=$3 WHERE id=$1", [
    id,
    state,
    status,
  ]);
  return { ...b, state, status, winner };
}
export function createStore(pool) {
  return {
    async resume(id) {
      const r = await pool.query(
        "SELECT * FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status IN ('pending','active') AND expires_at>now() ORDER BY created_at DESC LIMIT 1",
        [id],
      );
      return r.rows[0] ?? null;
    },
    async starterStatus(id, transform = null) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const player = (
          await c.query("SELECT * FROM ns_players WHERE discord_id=$1", [id])
        ).rows[0];
        const progress = starterProgress(player);
        if (!progress) throw new Error("No starter for this village.");
        if (transform !== null) {
          if (transform && !progress.canTransform)
            throw new Error("Monster Evolution requires level 100.");
          const busy = await c.query(
            "SELECT 1 FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status IN ('active','pending') AND (expires_at>now() OR state->>'mode'='ranked') UNION ALL SELECT 1 FROM ns_guardian_battles WHERE discord_id=$1 LIMIT 1",
            [id],
          );
          if (busy.rowCount)
            throw new Error("Finish your active battle first.");
          await c.query(
            "UPDATE ns_players SET starter_transformed=$2 WHERE discord_id=$1",
            [id, transform],
          );
          player.starter_transformed = transform;
        }
        return starterProgress(player);
      });
    },
    async profile(id) {
      return (
        (await pool.query("SELECT * FROM ns_players WHERE discord_id=$1", [id]))
          .rows[0] ?? null
      );
    },
    async setup(id, village, guide, fighter, journey = null) {
      if (!validSetup(village, guide, fighter))
        throw new Error("Invalid starter selection.");
      if (journey && !validJourney(journey.name, village, journey.starter))
        throw new Error("Invalid starter selection.");
      const r = await pool.query(
        "INSERT INTO ns_players(discord_id,village,guide,fighter,display_name,starter_id) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING *",
        [
          id,
          village,
          guide,
          fighter,
          journey?.name ?? null,
          journey?.starter ?? null,
        ],
      );
      return r.rows[0] ?? null;
    },
    async claim(id, type, date = new Date()) {
      const key = rewardPeriod(type, date);
      const amounts = {
        daily: [20, 25],
        weekly: [100, 150],
        monthly: [250, 400],
        yearly: [500, 800],
      };
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const r = await c.query(
          "INSERT INTO ns_claims(discord_id,reward_type,period_key) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING period_key",
          [id, type, key],
        );
        if (!r.rowCount) return null;
        const receipt = await c.query(
          "INSERT INTO ns_reward_receipts(discord_id,reward_key) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING reward_key",
          [id, "period:" + type + ":" + key],
        );
        if (!receipt.rowCount) return null;
        const [xp, coins] = amounts[type];
        await grant(c, id, xp, coins, "reward:" + type + ":" + key);
        if (type === "daily") {
          await advanceQuests(c, id, "daily_claim", date);
          await changeShards(c, id, DAILY_SHARDS, "reward");
        }
        return { xp, coins };
      });
    },
    async begin(p1, p2 = null, enemyId = null) {
      if (enemyId && (p2 || !encounter(enemyId)))
        throw new Error("Unknown encounter.");
      if (p1 === p2) throw new Error("Choose another player.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, p2 ? [p1, p2] : [p1]);
        const guardian = await c.query(
          "SELECT 1 FROM ns_guardian_battles WHERE discord_id=ANY($1::text[]) LIMIT 1",
          [p2 ? [p1, p2] : [p1]],
        );
        if (guardian.rowCount)
          throw new Error("Finish or abandon your guardian battle first.");
        const busy = await c.query(
          "SELECT id FROM ns_battles WHERE status IN ('pending','active') AND (expires_at > now() OR state->>'mode'='ranked') AND (p1=ANY($1::text[]) OR p2=ANY($1::text[])) LIMIT 1",
          [p2 ? [p1, p2] : [p1]],
        );
        if (busy.rowCount)
          throw new Error("A player already has an active or pending battle.");
        await c.query(
          "DELETE FROM ns_rank_queue WHERE discord_id=ANY($1::text[])",
          [p2 ? [p1, p2] : [p1]],
        );
        const id = randomUUID(),
          playerLocation = !p2
            ? (
                await c.query(
                  "SELECT p.village,w.place FROM ns_players p LEFT JOIN ns_world_position w USING(discord_id) WHERE p.discord_id=$1",
                  [p1],
                )
              ).rows[0]
            : null,
          localVillage =
            (playerLocation?.place &&
              findPlace(playerLocation.place)?.region) ||
            null,
          localHome = localVillage
            ? {
                water: "aquamarine",
                fire: "flamecrest",
                grass: "verdantia",
                electric: "voltaris",
                ice: "frostheim",
                rock: "stonehaven",
                flying: "cloudspire",
                steel: "ironhold",
              }[localVillage]
            : playerLocation?.village,
          enemy = p2
            ? null
            : (encounter(enemyId) ??
              pickWild(localHome) ??
              encounter("mist_wolf")),
          state = newBattle(p2 ? "duel" : "wild", enemy?.name ?? "");
        if (!p2) {
          if (
            enemyId &&
            wildRoster.some((e) => e.id === enemyId) &&
            enemy.type !== "normal" &&
            enemy.village !== localHome
          )
            throw new Error("Travel to this creature's region first.");
          state.enemyId = enemy.id;
          state.enemyType = enemy.type ?? null;
          state.enemyPattern = enemy.pattern;
          state.enemyBaseHit = enemy.baseHit ?? 8;
          if (enemy.signature) state.enemySignature = enemy.signature;
          startEnemyAI(state);
          state.encounterVillage =
            enemy.village ?? localHome ?? playerLocation?.village;
          if (enemyId && enemy.tier === "Veteran") {
            const progress = await c.query(
              "SELECT wins FROM ns_exploration WHERE discord_id=$1 AND village=$2",
              [p1, enemy.village],
            );
            if ((progress.rows[0]?.wins ?? 0) < 3)
              throw new Error(
                "Win three encounters in this village to unlock its veteran.",
              );
          }
          const companion = (
            await c.query(
              "SELECT name FROM ns_companions WHERE discord_id=$1",
              [p1],
            )
          ).rows[0]?.name;
          applyCompanion(state, companion);
          const pet = await c.query(
            "SELECT equipped FROM ns_world_pets WHERE discord_id=$1",
            [p1],
          );
          if (pet.rows[0]?.equipped) {
            state.energy[0] = Math.min(35, state.energy[0] + 5);
            state.dragonPet = true;
          }
        }
        const elements = await equippedElements(c, p2 ? [p1, p2] : [p1]);
        state.elements = elements;
        state.skills = elements.map(skillName);
        await snapshotBattlePortraits(c, p2 ? [p1, p2] : [p1], state);
        if (!p2) {
          state.names[1] = enemy.name;
          state.levels[1] = Math.max(
            enemy.tier === "Veteran" ? 3 : 1,
            state.levels[0],
          );
          state.maxHp[1] = maxHpForLevel(state.levels[1], enemy.baseHp ?? 60);
          state.hp[1] = state.maxHp[1];
        }
        enableMoves(state);
        await c.query(
          "INSERT INTO ns_battles(id,p1,p2,status,state,expires_at) VALUES ($1,$2,$3,$4,$5,now()+interval '10 minutes')",
          [id, p1, p2, p2 ? "pending" : "active", state],
        );
        return { id, p1, p2, state, status: p2 ? "pending" : "active" };
      });
    },
    async respond(id, actor, accept) {
      return transaction(pool, async (c) => {
        const r = await c.query(
          "SELECT *, expires_at > now() AS fresh FROM ns_battles WHERE id=$1 FOR UPDATE",
          [id],
        );
        const b = r.rows[0];
        if (!b || !b.fresh || b.status !== "pending" || b.p2 !== actor)
          throw new Error("This invitation is unavailable.");
        const status = accept ? "active" : "declined";
        await c.query("UPDATE ns_battles SET status=$2 WHERE id=$1", [
          id,
          status,
        ]);
        return { ...b, status };
      });
    },
    async act(id, actor, version, action) {
      return transaction(pool, async (c) => {
        const r = await c.query(
          "SELECT *, expires_at > now() AS fresh FROM ns_battles WHERE id=$1 FOR UPDATE",
          [id],
        );
        const b = r.rows[0];
        if (!b || !b.fresh || b.status !== "active")
          throw new Error("This battle is unavailable.");
        const expected = b.state.turn === 0 ? b.p1 : b.p2;
        if (actor !== expected || version !== b.state.version)
          throw new Error("It is not your turn or this button is stale.");
        const state = resolveTurn(b.state, action);
        return settleBattle(c, b, state);
      });
    },
  };
}
