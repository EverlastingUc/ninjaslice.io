import { randomUUID } from "node:crypto";
import { grant, lockPlayers, transaction } from "./db.mjs";
import { hasActiveRaid } from "./raid-access.mjs";
import { rankName } from "./rank-rules.mjs";
import { elements, relic } from "./world-data.mjs";
import {
  RAID_ACTION_DELAY_MS,
  RAID_CAPACITY,
  RAID_HP,
  raidReward,
  raidTurn,
} from "./raid-rules.mjs";

export class RaidError extends Error {}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function validId(id) {
  if (typeof id !== "string" || !uuid.test(id))
    throw new RaidError("Invalid raid ID.");
}
async function raidRow(c, guild, id, lock = false) {
  validId(id);
  const r = (
    await c.query(
      "SELECT *,expires_at>clock_timestamp() AS live FROM ns_raids WHERE id=$1 AND guild_id=$2" +
        (lock ? " FOR UPDATE" : ""),
      [id, guild],
    )
  ).rows[0];
  if (!r) throw new RaidError("Raid not found in this server.");
  if (lock)
    r.live = (
      await c.query(
        "SELECT expires_at>clock_timestamp() AS live FROM ns_raids WHERE id=$1",
        [id],
      )
    ).rows[0].live;
  return r;
}
async function memberRow(c, raid, id) {
  const m = (
    await c.query(
      "SELECT *,next_action_at<=clock_timestamp() AS ready FROM ns_raid_members WHERE raid_id=$1 AND discord_id=$2",
      [raid, id],
    )
  ).rows[0];
  if (!m) throw new RaidError("Join this raid first.");
  return m;
}
async function eligible(c, id) {
  const r = (
    await c.query(
      "SELECT rating,matches FROM ns_rankings WHERE discord_id=$1",
      [id],
    )
  ).rows[0];
  if (!r || rankName(r.rating, r.matches) !== "Kage")
    throw new RaidError("Kage rank is required.");
  const items = (
    await c.query(
      "SELECT item_id FROM ns_inventory WHERE discord_id=$1 AND quantity>0",
      [id],
    )
  ).rows;
  const owned = new Set(items.map((x) => x.item_id));
  if (
    ![
      ...elements.map(relic),
      "fairy_relic",
      "dark_relic",
      "dragons_tooth",
      "samurai_sword",
    ].every((x) => owned.has(x))
  )
    throw new RaidError(
      "All ritual relics, Dragon's Tooth and a Samurai Sword are required.",
    );
}
async function free(c, id) {
  if (await hasActiveRaid(c, [id]))
    throw new RaidError("Leave your current raid first.");
  const busy = await c.query(
    "SELECT 1 FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status IN ('pending','active') AND (expires_at>now() OR state->>'mode'='ranked') UNION ALL SELECT 1 FROM ns_guardian_battles WHERE discord_id=$1 LIMIT 1",
    [id],
  );
  if (busy.rowCount) throw new RaidError("Finish your active battle first.");
}
export function createRaidStore(pool) {
  return {
    async sweep() {
      return transaction(pool, async (c) => {
        await c.query(
          "UPDATE ns_raids SET status='expired' WHERE status='active' AND expires_at<=clock_timestamp()",
        );
        await c.query(
          "DELETE FROM ns_raid_enrollments e USING ns_raids r WHERE e.raid_id=r.id AND r.status<>'active' AND r.expires_at<now()-interval '30 days'",
        );
      });
    },
    async open(guild, id) {
      if (
        !guild ||
        !process.env.NINJA_EVENT_ADMIN_ID ||
        id !== process.env.NINJA_EVENT_ADMIN_ID
      )
        throw new RaidError("Only the configured event owner can open raids.");
      return transaction(pool, async (c) => {
        const event = (
          await c.query(
            "SELECT ends_at FROM ns_world_events WHERE element='dragon' AND ends_at>now() FOR SHARE",
          )
        ).rows[0];
        if (!event) throw new RaidError("Open the Dragon event first.");
        await c.query(
          "SELECT pg_advisory_xact_lock(hashtextextended($1, 12485))",
          [guild],
        );
        await c.query(
          "UPDATE ns_raids SET status='expired' WHERE guild_id=$1 AND status='active' AND expires_at<=now()",
          [guild],
        );
        if (
          (
            await c.query(
              "SELECT 1 FROM ns_raids WHERE guild_id=$1 AND status='active'",
              [guild],
            )
          ).rowCount
        )
          throw new RaidError("A raid is already active in this server.");
        return (
          await c.query(
            "INSERT INTO ns_raids(id,guild_id,status,hp,phase,expires_at) VALUES ($1,$2,'active',$3,1,LEAST(now()+interval '1 hour',$4::timestamptz)) RETURNING *",
            [randomUUID(), guild, RAID_HP, event.ends_at],
          )
        ).rows[0];
      });
    },
    async latest(guild) {
      return (
        (
          await pool.query(
            "SELECT r.*, (SELECT count(*)::int FROM ns_raid_members m WHERE m.raid_id=r.id AND m.left_at IS NULL) AS members, expires_at>clock_timestamp() AS live FROM ns_raids r WHERE guild_id=$1 ORDER BY created_at DESC LIMIT 1",
            [guild],
          )
        ).rows[0] ?? null
      );
    },
    async join(guild, raid, id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const r = await raidRow(c, guild, raid, true);
        if (r.status !== "active" || !r.live)
          throw new RaidError("Raid is closed.");
        const existing = (
          await c.query(
            "SELECT * FROM ns_raid_members WHERE raid_id=$1 AND discord_id=$2",
            [raid, id],
          )
        ).rows[0];
        if (existing) {
          if (existing.left_at)
            throw new RaidError("You cannot rejoin this raid.");
          return existing;
        }
        await free(c, id);
        await eligible(c, id);
        const count = (
          await c.query(
            "SELECT count(*)::int AS n FROM ns_raid_members WHERE raid_id=$1",
            [raid],
          )
        ).rows[0].n;
        if (count >= RAID_CAPACITY) throw new RaidError("Raid is full.");
        const receipt = await c.query(
          "INSERT INTO ns_raid_enrollments(raid_id,discord_id) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING discord_id",
          [raid, id],
        );
        if (!receipt.rowCount)
          throw new RaidError("You cannot rejoin this raid.");
        await c.query("DELETE FROM ns_rank_queue WHERE discord_id=$1", [id]);
        return (
          await c.query(
            "INSERT INTO ns_raid_members(raid_id,discord_id) VALUES ($1,$2) RETURNING *",
            [raid, id],
          )
        ).rows[0];
      });
    },
    async act(guild, raid, id, action, request) {
      if (typeof request !== "string" || !/^\d{1,20}$/.test(request))
        throw new RaidError("Invalid request ID.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const r = await raidRow(c, guild, raid, true);
        const m = await memberRow(c, raid, id);
        const previous = (
          await c.query("SELECT * FROM ns_raid_actions WHERE request_id=$1", [
            request,
          ])
        ).rows[0];
        if (previous) {
          if (
            previous.raid_id !== raid ||
            previous.discord_id !== id ||
            previous.action !== action
          )
            throw new RaidError("Request ID already used.");
          return {
            raid: r,
            member: m,
            damage: previous.damage,
            received: previous.received,
            replay: true,
          };
        }
        if (r.status !== "active" || !r.live || m.left_at)
          throw new RaidError("Raid is closed or you have left.");
        if (!m.ready) throw new RaidError("Wait for your action cooldown.");
        let next;
        try {
          next = raidTurn(r, m, action);
        } catch (e) {
          throw new RaidError(e.message);
        }
        const status = next.raid.hp === 0 ? "won" : "active";
        await c.query(
          "UPDATE ns_raids SET hp=$2,phase=$3,revision=$4,status=$5 WHERE id=$1",
          [raid, next.raid.hp, next.raid.phase, next.raid.revision, status],
        );
        await c.query(
          "UPDATE ns_raid_members SET hp=$3,energy=$4,damage=$5,actions=$6,heavy_ready=$7,next_action_at=clock_timestamp()+$8*interval '1 millisecond' WHERE raid_id=$1 AND discord_id=$2",
          [
            raid,
            id,
            next.member.hp,
            next.member.energy,
            next.member.damage,
            next.member.actions,
            next.member.heavy_ready,
            RAID_ACTION_DELAY_MS,
          ],
        );
        await c.query(
          "INSERT INTO ns_raid_actions(request_id,raid_id,discord_id,action,damage,received) VALUES ($1,$2,$3,$4,$5,$6)",
          [request, raid, id, action, next.damage, next.received],
        );
        return {
          raid: { ...r, ...next.raid, status },
          member: { ...m, ...next.member },
          damage: next.damage,
          received: next.received,
          replay: false,
        };
      });
    },
    async leave(guild, raid, id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const r = await raidRow(c, guild, raid, true);
        if (r.status !== "active" || !r.live)
          throw new RaidError("Raid is closed.");
        await memberRow(c, raid, id);
        await c.query(
          "UPDATE ns_raid_members SET left_at=COALESCE(left_at,now()) WHERE raid_id=$1 AND discord_id=$2",
          [raid, id],
        );
      });
    },
    async claim(guild, raid, id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const r = await raidRow(c, guild, raid, true);
        if (r.status !== "won")
          throw new RaidError("The raid has not been won.");
        const m = await memberRow(c, raid, id);
        if (m.left_at || !m.damage)
          throw new RaidError("No eligible contribution.");
        const reward = raidReward(m.damage);
        if (m.claimed_at) return { ...reward, alreadyClaimed: true };
        const receipt = await c.query(
          "INSERT INTO ns_reward_receipts(discord_id,reward_key) SELECT $1,'raid:dragon:' || (created_at AT TIME ZONE 'UTC')::date::text FROM ns_raids WHERE id=$2 ON CONFLICT DO NOTHING RETURNING reward_key",
          [id, raid],
        );
        if (!receipt.rowCount)
          throw new RaidError(
            "Dragon raid rewards are limited to one per UTC day.",
          );
        await grant(c, id, reward.xp, reward.coins, "raid:" + raid);
        await c.query(
          "UPDATE ns_raid_members SET claimed_at=now() WHERE raid_id=$1 AND discord_id=$2",
          [raid, id],
        );
        return { ...reward, alreadyClaimed: false };
      });
    },
  };
}
