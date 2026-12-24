import { hasActiveRaid } from "./raid-access.mjs";
import { elements, relic } from "./world-data.mjs";
import { lockPlayers, transaction } from "./db.mjs";
const ownedTables = [
  "ns_command_limits",
  "ns_claims",
  "ns_ledger",
  "ns_quest_progress",
  "ns_inventory",
  "ns_item_events",
  "ns_rank_queue",
  "ns_rankings",
  "ns_element_trials",
  "ns_element_unlocks",
  "ns_equipped_elements",
  "ns_preferences",
  "ns_chat_progress",
  "ns_chat_awards",
  "ns_practice",
  "ns_companions",
  "ns_exploration",
];
export function createPrivacyStore(pool) {
  return {
    async exportData(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const data = {
          profile: (
            await c.query("SELECT * FROM ns_players WHERE discord_id=$1", [id])
          ).rows[0],
        };
        for (const table of ownedTables) {
          data[table] = (
            await c.query("SELECT * FROM " + table + " WHERE discord_id=$1", [
              id,
            ])
          ).rows;
        }
        for (const [key, table] of Object.entries({
          worldPosition: "ns_world_position",
          worldGather: "ns_world_gather",
          guardian: "ns_guardian_battles",
          worldPet: "ns_world_pets",
        }))
          data[key] = (
            await c.query("SELECT * FROM " + table + " WHERE discord_id=$1", [
              id,
            ])
          ).rows;
        data.raids = (
          await c.query("SELECT * FROM ns_raid_members WHERE discord_id=$1", [
            id,
          ])
        ).rows;
        data.raidActions = (
          await c.query("SELECT * FROM ns_raid_actions WHERE discord_id=$1", [
            id,
          ])
        ).rows;
        data.farm = (
          await c.query(
            "SELECT slot,crop,ready_at FROM ns_farm_plots WHERE discord_id=$1",
            [id],
          )
        ).rows;
        data.rewardReceipts = (
          await c.query(
            "SELECT reward_key,created_at FROM ns_reward_receipts WHERE discord_id=$1",
            [id],
          )
        ).rows;
        data.farmCooldowns = (
          await c.query(
            "SELECT slot,ready_at FROM ns_farm_cooldowns WHERE discord_id=$1",
            [id],
          )
        ).rows;
        data.accountCooldown = (
          await c.query(
            "SELECT reset_at,ranked_after FROM ns_account_cooldowns WHERE discord_id=$1",
            [id],
          )
        ).rows;
        data.battles = (
          await c.query(
            "SELECT id,status,state,created_at FROM ns_battles WHERE p1=$1 OR p2=$1 ORDER BY created_at DESC",
            [id],
          )
        ).rows;
        return data;
      });
    },
    async resetProgress(id, confirmation) {
      if (confirmation !== "RESET")
        throw new Error("Type RESET to confirm the progress reset.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        if (await hasActiveRaid(c, [id]))
          throw new Error("Leave your active raid first.");
        const active = await c.query(
          "SELECT 1 FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status IN ('active','pending') AND (expires_at>now() OR state->>'mode'='ranked') LIMIT 1",
          [id],
        );
        if (active.rowCount) throw new Error("Finish active battles first.");
        if (
          (
            await c.query(
              "SELECT 1 FROM ns_guardian_battles WHERE discord_id=$1",
              [id],
            )
          ).rowCount
        )
          throw new Error("Finish or abandon your guardian battle first.");
        const cooldown = await c.query(
          "SELECT 1 FROM ns_account_cooldowns WHERE discord_id=$1 AND reset_at>now()-interval '30 days'",
          [id],
        );
        if (cooldown.rowCount)
          throw new Error("Progress can be reset once every 30 days.");
        await c.query(
          "INSERT INTO ns_account_cooldowns(discord_id,reset_at,ranked_after) VALUES ($1,now(),now()) ON CONFLICT(discord_id) DO UPDATE SET reset_at=now()",
          [id],
        );
        await c.query(
          "INSERT INTO ns_ledger(discord_id,xp_delta,coin_delta,reason) SELECT discord_id,-xp,-coins,'progress_reset' FROM ns_players WHERE discord_id=$1",
          [id],
        );
        await c.query(
          "UPDATE ns_players SET xp=0,coins=0 WHERE discord_id=$1",
          [id],
        );
        await c.query(
          "DELETE FROM ns_inventory WHERE discord_id=$1 AND NOT (item_id=ANY($2::text[]))",
          [
            id,
            [
              ...elements.map(relic),
              "fairy_relic",
              "dark_relic",
              "dragons_tooth",
              "samurai_sword",
              "dragon_egg",
            ],
          ],
        );
        await c.query("DELETE FROM ns_farm_plots WHERE discord_id=$1", [id]);
        await c.query("DELETE FROM ns_rank_queue WHERE discord_id=$1", [id]);
        return true;
      });
    },
    async deleteAccount(id, confirmed) {
      if (confirmed !== true)
        throw new Error("Confirm account deletion explicitly.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        if (await hasActiveRaid(c, [id]))
          throw new Error("Leave your active raid first.");
        const active = await c.query(
          "SELECT id FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status IN ('active','pending') AND (expires_at>now() OR state->>'mode'='ranked') LIMIT 1",
          [id],
        );
        if (active.rowCount)
          throw new Error(
            "Finish your active battles before deleting your account.",
          );
        await c.query("DELETE FROM ns_raid_members WHERE discord_id=$1", [id]);
        for (const table of [
          "ns_guardian_battles",
          "ns_world_position",
          "ns_world_gather",
          "ns_world_pets",
        ])
          await c.query("DELETE FROM " + table + " WHERE discord_id=$1", [id]);
        await c.query(
          "DELETE FROM ns_ranked_results WHERE battle_id IN (SELECT id FROM ns_battles WHERE p1=$1 OR p2=$1)",
          [id],
        );
        await c.query("DELETE FROM ns_battles WHERE p1=$1 OR p2=$1", [id]);
        await c.query("DELETE FROM ns_farm_plots WHERE discord_id=$1", [id]);
        await c.query(
          "INSERT INTO ns_account_cooldowns(discord_id,reset_at,ranked_after) VALUES ($1,now(),now()+interval '30 days') ON CONFLICT(discord_id) DO UPDATE SET ranked_after=GREATEST(ns_account_cooldowns.ranked_after,EXCLUDED.ranked_after)",
          [id],
        );
        for (const table of ownedTables)
          await c.query("DELETE FROM " + table + " WHERE discord_id=$1", [id]);
        await c.query("DELETE FROM ns_moderation_audit WHERE actor_id=$1", [
          id,
        ]);
        await c.query("DELETE FROM ns_chat_settings_audit WHERE actor_id=$1", [
          id,
        ]);
        await c.query(
          "UPDATE ns_chat_settings SET updated_by='deleted' WHERE updated_by=$1",
          [id],
        );
        await c.query("DELETE FROM ns_players WHERE discord_id=$1", [id]);
        return true;
      });
    },
  };
}
