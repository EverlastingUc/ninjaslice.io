import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import pg from "pg";

test(
  "legacy XP migration preserves level and fractional progress",
  {
    skip: !process.env.PG_TEST_DATABASE_URL,
  },
  async () => {
    const admin = new pg.Pool({
      connectionString: process.env.PG_TEST_DATABASE_URL,
    });
    const schema = "ns_curve_" + randomUUID().replaceAll("-", "");
    let pool;
    try {
      await admin.query('CREATE SCHEMA "' + schema + '"');
      pool = new pg.Pool({
        connectionString: process.env.PG_TEST_DATABASE_URL,
        options: "-c search_path=" + schema,
      });
      await pool.query(
        await readFile(new URL("../bot/schema.sql", import.meta.url), "utf8"),
      );
      await pool.query(
        "INSERT INTO ns_players(discord_id,village,guide,fighter,xp) VALUES ('test','aquamarine','Aiko','Ren',245)",
      );
      await pool.query(
        await readFile(
          new URL(
            "../bot/migrations/010_progression_curve.sql",
            import.meta.url,
          ),
          "utf8",
        ),
      );
      assert.equal(
        (await pool.query("SELECT xp FROM ns_players WHERE discord_id='test'"))
          .rows[0].xp,
        "435",
      );
      assert.equal(
        (
          await pool.query(
            "SELECT xp_delta FROM ns_ledger WHERE discord_id='test'",
          )
        ).rows[0].xp_delta,
        "190",
      );
    } finally {
      await pool?.end();
      await admin.query('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
      await admin.end();
    }
  },
);
