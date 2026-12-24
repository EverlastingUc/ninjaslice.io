import { transaction, lockPlayers, grant } from "./db.mjs";
import { quests, items, questPeriod, advanceQuests } from "./quests.mjs";
export function createQuestStore(pool) {
  return {
    async list(id, date = new Date()) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await advanceQuests(c, id, "onboarding", date);
        const result = await c.query(
          "SELECT quest_id,period_key,progress,claimed_at FROM ns_quest_progress WHERE discord_id=$1 AND period_key=ANY($2::text[])",
          [id, [...new Set(quests.map((q) => questPeriod(q, date)))]],
        );
        const receipts = await c.query(
          "SELECT reward_key FROM ns_reward_receipts WHERE discord_id=$1 AND reward_key LIKE 'quest:%'",
          [id],
        );
        const claimedKeys = new Set(receipts.rows.map((r) => r.reward_key));
        return quests.map((q) => {
          const row = result.rows.find(
            (r) => r.quest_id === q.id && r.period_key === questPeriod(q, date),
          );
          return {
            ...q,
            progress: row?.progress ?? 0,
            claimed:
              Boolean(row?.claimed_at) ||
              claimedKeys.has("quest:" + q.id + ":" + questPeriod(q, date)),
          };
        });
      });
    },
    async claim(id, questId, date = new Date()) {
      const q = quests.find((q) => q.id === questId);
      if (!q) throw new Error("Unknown quest.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await advanceQuests(c, id, "onboarding", date);
        const period = questPeriod(q, date);
        const r = await c.query(
          "SELECT progress,claimed_at FROM ns_quest_progress WHERE discord_id=$1 AND quest_id=$2 AND period_key=$3 FOR UPDATE",
          [id, q.id, period],
        );
        const row = r.rows[0];
        if (!row || row.progress < q.target)
          throw new Error("Quest is not complete.");
        if (row.claimed_at) throw new Error("Quest already claimed.");
        const receipt = await c.query(
          "INSERT INTO ns_reward_receipts(discord_id,reward_key) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING reward_key",
          [id, "quest:" + q.id + ":" + period],
        );
        if (!receipt.rowCount) throw new Error("Quest already claimed.");
        await c.query(
          "UPDATE ns_quest_progress SET claimed_at=now() WHERE discord_id=$1 AND quest_id=$2 AND period_key=$3",
          [id, q.id, period],
        );
        await grant(c, id, q.xp, q.coins, "quest:" + q.id + ":" + period);
        await c.query(
          "INSERT INTO ns_inventory(discord_id,item_id,quantity) VALUES ($1,$2,1) ON CONFLICT (discord_id,item_id) DO UPDATE SET quantity=ns_inventory.quantity+1",
          [id, q.item],
        );
        return { xp: q.xp, coins: q.coins, item: items[q.item].name };
      });
    },
    async inventory(id) {
      const player = await pool.query(
        "SELECT discord_id FROM ns_players WHERE discord_id=$1",
        [id],
      );
      if (!player.rowCount)
        throw new Error("Create a NinjaSlice profile with /start first.");
      const r = await pool.query(
        "SELECT item_id,quantity FROM ns_inventory WHERE discord_id=$1 ORDER BY item_id",
        [id],
      );
      return r.rows.map((row) => ({
        ...row,
        name: items[row.item_id]?.name ?? row.item_id,
      }));
    },
  };
}
