import { validateStyle } from "./profile-style.mjs";
import { lockPlayers, transaction } from "./db.mjs";

export function pageNumber(value = 1) {
  if (!Number.isSafeInteger(value) || value < 1 || value > 1000)
    throw new Error("Invalid page.");
  return value;
}
export function createInsights(pool) {
  return {
    async profileVisibility(id) {
      const result = await pool.query(
        "SELECT private_profile FROM ns_preferences WHERE discord_id=$1",
        [id],
      );
      return result.rows[0]?.private_profile !== true;
    },
    async customize(id, input, reset = false) {
      const style = validateStyle(input);
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        if (reset) {
          await c.query(
            "UPDATE ns_players SET profile_title=NULL,profile_color=NULL,profile_motto=NULL,profile_background=NULL WHERE discord_id=$1",
            [id],
          );
        } else {
          for (const [key, value] of Object.entries(style)) {
            const columns = {
              title: "profile_title",
              color: "profile_color",
              motto: "profile_motto",
              background: "profile_background",
            };
            await c.query(
              "UPDATE ns_players SET " +
                columns[key] +
                "=$2 WHERE discord_id=$1",
              [id, value || null],
            );
          }
        }
        return (
          await c.query("SELECT * FROM ns_players WHERE discord_id=$1", [id])
        ).rows[0];
      });
    },
    async profileRank(id) {
      return (
        (
          await pool.query(
            "SELECT rating,matches FROM ns_rankings WHERE discord_id=$1",
            [id],
          )
        ).rows[0] ?? null
      );
    },
    async stats(id) {
      const player = await pool.query(
        "SELECT wins FROM ns_players WHERE discord_id=$1",
        [id],
      );
      if (!player.rowCount)
        throw new Error("Create a NinjaSlice profile with /start first.");
      const r = await pool.query(
        `SELECT count(*)::int AS total,
        count(*) FILTER (WHERE CASE WHEN r.winner IS NOT NULL THEN r.winner=$1
          ELSE (b.p1=$1 AND (b.state->'hp'->>1)::int=0) OR (b.p2=$1 AND (b.state->'hp'->>0)::int=0) END)::int AS wins
        FROM ns_battles b LEFT JOIN ns_ranked_results r ON r.battle_id=b.id
        WHERE b.status='complete' AND (b.p1=$1 OR b.p2=$1)`,
        [id],
      );
      const { total, wins } = r.rows[0];
      return {
        total,
        wins,
        losses: total - wins,
        winRate: total ? Math.round((wins * 100) / total) : 0,
      };
    },
    async history(id, page = 1) {
      pageNumber(page);
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return (
          await c.query(
            `SELECT b.id,b.p1,b.p2,b.state,b.status,b.created_at,r.winner FROM ns_battles b
          LEFT JOIN ns_ranked_results r ON r.battle_id=b.id
          WHERE b.status='complete' AND (b.p1=$1 OR b.p2=$1)
          ORDER BY b.created_at DESC,b.id DESC LIMIT 10 OFFSET $2`,
            [id, (page - 1) * 10],
          )
        ).rows;
      });
    },
    async preferences(id, updates = null) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        await c.query(
          "INSERT INTO ns_preferences(discord_id) VALUES ($1) ON CONFLICT DO NOTHING",
          [id],
        );
        if (updates) {
          const allowed = ["notifications", "private_profile"];
          for (const [key, value] of Object.entries(updates)) {
            if (!allowed.includes(key) || typeof value !== "boolean")
              throw new Error("Invalid preference.");
            await c.query(
              "UPDATE ns_preferences SET " + key + "=$2 WHERE discord_id=$1",
              [id, value],
            );
          }
        }
        return (
          await c.query("SELECT * FROM ns_preferences WHERE discord_id=$1", [
            id,
          ])
        ).rows[0];
      });
    },
    async exploration(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return (
          await c.query(
            "SELECT village,wins FROM ns_exploration WHERE discord_id=$1",
            [id],
          )
        ).rows;
      });
    },
    async notifyEnabled(id) {
      return Boolean(
        (
          await pool.query(
            "SELECT notifications FROM ns_preferences WHERE discord_id=$1",
            [id],
          )
        ).rows[0]?.notifications,
      );
    },
    async audit(guild, actor, action) {
      await pool.query(
        "INSERT INTO ns_moderation_audit(guild_id,actor_id,action) VALUES ($1,$2,$3)",
        [guild, actor, action],
      );
    },
  };
}
