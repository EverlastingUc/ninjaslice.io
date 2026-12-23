import { transaction, grant } from "./db.mjs";
export const CHAT_XP = Object.freeze({
  xp: 2,
  cooldownSeconds: 60,
  dailyAwards: 20,
});
export function eligibleChatMessage(message, now = Date.now()) {
  return Boolean(
    Number.isFinite(message.createdTimestamp) &&
      now - message.createdTimestamp >= -5000 &&
      now - message.createdTimestamp <= 30000 &&
      message.guildId &&
      message.author &&
      !message.author.bot &&
      !message.webhookId &&
      !message.system &&
      [0, 19].includes(message.type),
  );
}
// This only limits database traffic. PostgreSQL enforces the actual limits.
export function createChatThrottle(now = Date.now) {
  const recent = new Map();
  return (guildId, userId) => {
    const key = guildId + ":" + userId,
      time = now(),
      last = recent.get(key);
    if (last !== undefined && time - last < 15000) return false;
    recent.delete(key);
    recent.set(key, time);
    if (recent.size > 10000) recent.delete(recent.keys().next().value);
    return true;
  };
}
export function createChatXpStore(pool) {
  return {
    async enabled(guildId) {
      const r = await pool.query(
        "SELECT enabled FROM ns_chat_settings WHERE guild_id=$1",
        [guildId],
      );
      return r.rows[0]?.enabled === true;
    },
    async configure(guildId, actorId, enabled) {
      if (typeof enabled !== "boolean")
        throw new Error("Invalid chat XP setting");
      return transaction(pool, async (c) => {
        const r = await c.query(
          "INSERT INTO ns_chat_settings(guild_id,enabled,updated_by) VALUES ($1,$2,$3) ON CONFLICT (guild_id) DO UPDATE SET enabled=EXCLUDED.enabled,updated_by=EXCLUDED.updated_by,updated_at=now() WHERE ns_chat_settings.enabled IS DISTINCT FROM EXCLUDED.enabled RETURNING guild_id",
          [guildId, enabled, actorId],
        );
        if (r.rowCount)
          await c.query(
            "INSERT INTO ns_chat_settings_audit(guild_id,actor_id,enabled) VALUES ($1,$2,$3)",
            [guildId, actorId, enabled],
          );
      });
    },
    async award(guildId, userId, messageId) {
      return transaction(pool, async (c) => {
        const setting = await c.query(
          "SELECT enabled FROM ns_chat_settings WHERE guild_id=$1 FOR SHARE",
          [guildId],
        );
        if (!setting.rows[0]?.enabled) return false;
        const player = await c.query(
          "SELECT discord_id FROM ns_players WHERE discord_id=$1 FOR UPDATE",
          [userId],
        );
        if (!player.rowCount) return false;
        const progress = await c.query(
          "SELECT last_award_at <= now() - ($3 * interval '1 second') AS ready, CASE WHEN day_key=(now() AT TIME ZONE 'UTC')::date THEN awards ELSE 0 END AS count FROM ns_chat_progress WHERE guild_id=$1 AND discord_id=$2",
          [guildId, userId, CHAT_XP.cooldownSeconds],
        );
        if (
          progress.rowCount &&
          (!progress.rows[0].ready ||
            progress.rows[0].count >= CHAT_XP.dailyAwards)
        )
          return false;
        const receipt = await c.query(
          "INSERT INTO ns_chat_awards(message_id,guild_id,discord_id) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING message_id",
          [messageId, guildId, userId],
        );
        if (!receipt.rowCount) return false;
        await c.query(
          "INSERT INTO ns_chat_progress(guild_id,discord_id,day_key,awards,last_award_at) VALUES ($1,$2,(now() AT TIME ZONE 'UTC')::date,1,now()) ON CONFLICT (guild_id,discord_id) DO UPDATE SET day_key=EXCLUDED.day_key,awards=CASE WHEN ns_chat_progress.day_key=EXCLUDED.day_key THEN ns_chat_progress.awards+1 ELSE 1 END,last_award_at=EXCLUDED.last_award_at",
          [guildId, userId],
        );
        await grant(
          c,
          userId,
          CHAT_XP.xp,
          0,
          "chat:" + guildId + ":" + messageId,
        );
        return true;
      });
    },
  };
}
