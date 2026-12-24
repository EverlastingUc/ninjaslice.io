import { hasActiveRaid } from "./raid-access.mjs";
import { enableMoves } from "./moves.mjs";
import { randomUUID } from "node:crypto";
import {
  transaction,
  lockPlayers,
  grant,
  snapshotBattlePortraits,
} from "./db.mjs";
import { equippedElements, skillName } from "./elements.mjs";
import { newBattle } from "./game.mjs";
import { advanceQuests } from "./quests.mjs";
import {
  INITIAL_RATING,
  compatible,
  ensureRankings,
  rankName,
  applyRankResult,
} from "./rank-rules.mjs";
async function queueLock(c) {
  await c.query("SELECT id FROM ns_rank_queue_lock WHERE id=1 FOR UPDATE");
}
async function busy(c, ids) {
  if (await hasActiveRaid(c, ids)) return true;
  if (
    (
      await c.query(
        "SELECT 1 FROM ns_guardian_battles WHERE discord_id=ANY($1::text[]) LIMIT 1",
        [ids],
      )
    ).rowCount
  )
    return true;
  return (
    (
      await c.query(
        "SELECT id FROM ns_battles WHERE status IN ('pending','active') AND (expires_at>now() OR state->>'mode'='ranked') AND (p1=ANY($1::text[]) OR p2=ANY($1::text[])) LIMIT 1",
        [ids],
      )
    ).rowCount > 0
  );
}
async function recentPair(c, a, b) {
  const r = await c.query(
    "SELECT count(*) AS n FROM ns_ranked_results WHERE created_at>now()-interval '24 hours' AND ((p1=$1 AND p2=$2) OR (p1=$2 AND p2=$1))",
    [a, b],
  );
  return Number(r.rows[0].n) >= 2;
}
async function settleExpired(pool, playerId = null) {
  const rows = await pool.query(
    "SELECT id FROM ns_battles WHERE status='active' AND state->>'mode'='ranked' AND expires_at<=now() AND ($1::text IS NULL OR p1=$1 OR p2=$1) ORDER BY expires_at LIMIT 50",
    [playerId],
  );
  for (const { id } of rows.rows) {
    await transaction(pool, async (c) => {
      const r = await c.query(
        "SELECT * FROM ns_battles WHERE id=$1 AND status='active' AND expires_at<=now() FOR UPDATE SKIP LOCKED",
        [id],
      );
      const b = r.rows[0];
      if (!b) return;
      const state = b.state;
      if (!state.version) {
        state.log = "Ranked match expired without a move.";
        await c.query(
          "UPDATE ns_battles SET status='declined',state=$2 WHERE id=$1",
          [id, state],
        );
        return;
      }
      const winner = state.turn === 0 ? b.p2 : b.p1;
      await lockPlayers(c, [b.p1, b.p2]);
      const result = await applyRankResult(c, b, winner);
      await grant(c, winner, 30, 10, "battle:" + id);
      await advanceQuests(c, winner, "duel_win");
      await c.query("UPDATE ns_players SET wins=wins+1 WHERE discord_id=$1", [
        winner,
      ]);
      state.log = "Turn timed out. Winner gained " + result.delta + " rating.";
      await c.query(
        "UPDATE ns_battles SET status='complete',state=$2 WHERE id=$1",
        [id, state],
      );
    });
  }
}
export function createRankedStore(pool) {
  return {
    async join(id) {
      await settleExpired(pool, id);
      return transaction(pool, async (c) => {
        await queueLock(c);
        const own = await c.query(
          "SELECT COALESCE(r.rating,$2) AS rating,COALESCE(q.joined_at,now()) AS joined_at FROM ns_players p LEFT JOIN ns_rankings r ON r.discord_id=p.discord_id LEFT JOIN ns_rank_queue q ON q.discord_id=p.discord_id AND q.expires_at>now() WHERE p.discord_id=$1",
          [id, INITIAL_RATING],
        );
        if (!own.rowCount)
          throw new Error("Create a NinjaSlice profile with /start first.");
        const candidates = await c.query(
          "SELECT q.discord_id,q.joined_at,r.rating FROM ns_rank_queue q JOIN ns_rankings r USING(discord_id) WHERE q.discord_id<>$1 AND q.expires_at>now() AND NOT EXISTS (SELECT 1 FROM ns_battles b WHERE b.status IN ('pending','active') AND b.expires_at>now() AND (b.p1=q.discord_id OR b.p2=q.discord_id)) ORDER BY q.joined_at LIMIT 100",
          [id],
        );
        let candidate = null;
        for (const row of candidates.rows) {
          if (
            compatible(own.rows[0], row) &&
            !(await recentPair(c, id, row.discord_id))
          ) {
            candidate = row;
            break;
          }
        }
        const ids = candidate ? [id, candidate.discord_id] : [id];
        await lockPlayers(c, ids);
        const cooldown = await c.query(
          "SELECT 1 FROM ns_account_cooldowns WHERE discord_id=$1 AND ranked_after>now()",
          [id],
        );
        if (cooldown.rowCount)
          throw new Error(
            "Ranked access is on cooldown after account deletion.",
          );
        if (await busy(c, [id]))
          throw new Error("A player already has an active or pending battle.");
        await ensureRankings(c, [id]);
        if (candidate) {
          const stillQueued = await c.query(
            "SELECT discord_id FROM ns_rank_queue WHERE discord_id=$1 AND expires_at>now()",
            [candidate.discord_id],
          );
          if (
            stillQueued.rowCount &&
            !(await busy(c, [candidate.discord_id])) &&
            !(await recentPair(c, id, candidate.discord_id))
          ) {
            const current = await c.query(
              "SELECT discord_id,rating FROM ns_rankings WHERE discord_id=ANY($1::text[])",
              [ids],
            );
            const ratings = new Map(
              current.rows.map((r) => [r.discord_id, r.rating]),
            );
            if (
              compatible(
                { ...own.rows[0], rating: ratings.get(id) },
                { ...candidate, rating: ratings.get(candidate.discord_id) },
              )
            ) {
              const battleId = randomUUID(),
                state = { ...newBattle("duel"), mode: "ranked" };
              state.elements = await equippedElements(c, [
                candidate.discord_id,
                id,
              ]);
              state.skills = state.elements.map(skillName);
              await snapshotBattlePortraits(
                c,
                [candidate.discord_id, id],
                state,
              );
              enableMoves(state);
              await c.query(
                "INSERT INTO ns_battles(id,p1,p2,status,state,expires_at) VALUES ($1,$2,$3,'active',$4,now()+interval '10 minutes')",
                [battleId, candidate.discord_id, id, state],
              );
              await c.query(
                "DELETE FROM ns_rank_queue WHERE discord_id=ANY($1::text[])",
                [ids],
              );
              return {
                battle: {
                  id: battleId,
                  p1: candidate.discord_id,
                  p2: id,
                  state,
                  status: "active",
                },
              };
            }
          }
        }
        await c.query(
          "INSERT INTO ns_rank_queue(discord_id) VALUES ($1) ON CONFLICT (discord_id) DO UPDATE SET joined_at=CASE WHEN ns_rank_queue.expires_at<=now() THEN now() ELSE ns_rank_queue.joined_at END,expires_at=CASE WHEN ns_rank_queue.expires_at<=now() THEN now()+interval '10 minutes' ELSE ns_rank_queue.expires_at END",
          [id],
        );
        return { queued: true };
      });
    },
    async cancel(id) {
      return transaction(pool, async (c) => {
        await queueLock(c);
        await lockPlayers(c, [id]);
        const r = await c.query(
          "DELETE FROM ns_rank_queue WHERE discord_id=$1 AND expires_at>now() RETURNING discord_id",
          [id],
        );
        return Boolean(r.rowCount);
      });
    },
    async status(id) {
      await settleExpired(pool, id);
      const player = await pool.query(
        "SELECT p.discord_id,COALESCE(r.rating,$2) AS rating,COALESCE(r.matches,0) AS matches,COALESCE(r.wins,0) AS wins,COALESCE(r.losses,0) AS losses FROM ns_players p LEFT JOIN ns_rankings r USING(discord_id) WHERE p.discord_id=$1",
        [id, INITIAL_RATING],
      );
      if (!player.rowCount)
        throw new Error("Create a NinjaSlice profile with /start first.");
      const p = player.rows[0];
      const battle =
        (
          await pool.query(
            "SELECT * FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status='active' AND expires_at>now() AND state->>'mode'='ranked' ORDER BY created_at DESC LIMIT 1",
            [id],
          )
        ).rows[0] ?? null;
      const queue =
        (
          await pool.query(
            "SELECT joined_at,expires_at FROM ns_rank_queue WHERE discord_id=$1 AND expires_at>now()",
            [id],
          )
        ).rows[0] ?? null;
      const last =
        (
          await pool.query(
            "SELECT * FROM ns_ranked_results WHERE p1=$1 OR p2=$1 ORDER BY created_at DESC LIMIT 1",
            [id],
          )
        ).rows[0] ?? null;
      return { ...p, rank: rankName(p.rating, p.matches), battle, queue, last };
    },
    async settleExpired() {
      await settleExpired(pool);
    },
    async leaderboard() {
      return (
        await pool.query(
          "SELECT r.discord_id,r.rating,r.matches,r.wins,r.losses FROM ns_rankings r LEFT JOIN ns_preferences p USING(discord_id) WHERE r.matches>0 AND NOT COALESCE(p.private_profile,false) ORDER BY r.rating DESC,r.wins DESC,r.discord_id LIMIT 10",
        )
      ).rows;
    },
  };
}
