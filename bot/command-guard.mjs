import { setTimeout, clearTimeout } from "node:timers";

export const COMMAND_LIMIT = 20;
export const COMMAND_WINDOW_MS = 60000;

const consumeSql = `
  INSERT INTO ns_command_limits(discord_id, attempts, expires_at)
  VALUES ($1, 1, statement_timestamp() + $2 * interval '1 millisecond')
  ON CONFLICT (discord_id) DO UPDATE SET
    attempts = CASE
      WHEN ns_command_limits.expires_at <= statement_timestamp() THEN 1
      ELSE LEAST(ns_command_limits.attempts + 1, $3 + 1)
    END,
    expires_at = CASE
      WHEN ns_command_limits.expires_at <= statement_timestamp() THEN EXCLUDED.expires_at
      ELSE ns_command_limits.expires_at
    END
  RETURNING attempts
`;

export function createCommandGuard(pool) {
  return {
    async allow(id) {
      if (typeof id !== "string" || !/^\d{1,20}$/.test(id))
        throw new TypeError("Invalid Discord user ID.");

      // Discord requires an initial response within three seconds. Bound the
      // entire operation, including time spent waiting for a pool connection.
      let timer;
      try {
        const timeout = new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Command limit unavailable.")),
            1500,
          );
        });
        const result = await Promise.race([
          pool.query({
            text: consumeSql,
            values: [id, COMMAND_WINDOW_MS, COMMAND_LIMIT],
            query_timeout: 1500,
          }),
          timeout,
        ]);
        return result.rows[0].attempts <= COMMAND_LIMIT;
      } finally {
        clearTimeout(timer);
      }
    },
    async sweep() {
      return pool.query(`
        DELETE FROM ns_command_limits
        WHERE discord_id IN (
          SELECT discord_id FROM ns_command_limits
          WHERE expires_at <= statement_timestamp()
          ORDER BY expires_at
          LIMIT 1000
          FOR UPDATE SKIP LOCKED
        )
      `);
    },
  };
}
