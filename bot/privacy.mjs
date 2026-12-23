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
        data.battles = (
          await c.query(
            "SELECT id,status,state,created_at FROM ns_battles WHERE p1=$1 OR p2=$1 ORDER BY created_at DESC",
            [id],
          )
        ).rows;
        return data;
      });
    },
    async deleteAccount(id, confirmed) {
      if (confirmed !== true)
        throw new Error("Confirm account deletion explicitly.");
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const active = await c.query(
          "SELECT id FROM ns_battles WHERE (p1=$1 OR p2=$1) AND status IN ('active','pending') AND (expires_at>now() OR state->>'mode'='ranked') LIMIT 1",
          [id],
        );
        if (active.rowCount)
          throw new Error(
            "Finish your active battles before deleting your account.",
          );
        await c.query(
          "DELETE FROM ns_ranked_results WHERE battle_id IN (SELECT id FROM ns_battles WHERE p1=$1 OR p2=$1)",
          [id],
        );
        await c.query("DELETE FROM ns_battles WHERE p1=$1 OR p2=$1", [id]);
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
