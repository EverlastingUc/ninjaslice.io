import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import {
  COMMAND_LIMIT,
  COMMAND_WINDOW_MS,
  createCommandGuard,
} from "../bot/command-guard.mjs";

test("command guard validates IDs and enforces the returned limit", async () => {
  const queries = [];
  const guard = createCommandGuard({
    query: async (query) => {
      queries.push(query);
      return {
        rows: [
          {
            attempts: queries.length === 1 ? COMMAND_LIMIT : COMMAND_LIMIT + 1,
          },
        ],
      };
    },
  });
  await assert.rejects(() => guard.allow("invalid"), TypeError);
  assert.equal(await guard.allow("123"), true);
  assert.equal(await guard.allow("123"), false);
  assert.deepEqual(queries[0].values, [
    "123",
    COMMAND_WINDOW_MS,
    COMMAND_LIMIT,
  ]);
  await guard.sweep();
  assert.equal(typeof queries[2], "string");
});

test("command guard rejects database errors", async () => {
  const guard = createCommandGuard({
    query: async () => {
      throw new Error("Database unavailable");
    },
  });
  await assert.rejects(() => guard.allow("123"), /Database unavailable/);
});

test(
  "PostgreSQL shares limits across workers and removes expired windows",
  {
    skip: !process.env.PG_TEST_DATABASE_URL,
  },
  async () => {
    const connectionString = process.env.PG_TEST_DATABASE_URL;
    const admin = new pg.Pool({ connectionString });
    const schema = "ns_guard_test_" + randomUUID().replaceAll("-", "");
    let first, second;
    try {
      await admin.query('CREATE SCHEMA "' + schema + '"');
      const options = "-c search_path=" + schema;
      first = new pg.Pool({ connectionString, options });
      second = new pg.Pool({ connectionString, options });
      await first.query(
        await readFile(
          new URL("../bot/migrations/008_command_limits.sql", import.meta.url),
          "utf8",
        ),
      );
      const guards = [createCommandGuard(first), createCommandGuard(second)];
      const results = await Promise.all(
        Array.from({ length: COMMAND_LIMIT + 10 }, (_, index) =>
          guards[index % 2].allow("123"),
        ),
      );
      assert.equal(results.filter(Boolean).length, COMMAND_LIMIT);
      assert.equal(await guards[1].allow("456"), true);
      await first.query(
        "UPDATE ns_command_limits SET expires_at=statement_timestamp()-interval '1 second' WHERE discord_id='123'",
      );
      assert.equal(await guards[0].allow("123"), true);
      await first.query(
        "UPDATE ns_command_limits SET expires_at=statement_timestamp()-interval '1 second' WHERE discord_id='123'",
      );
      assert.equal((await guards[1].sweep()).rowCount, 1);
      assert.equal(
        (await first.query("SELECT discord_id FROM ns_command_limits")).rows[0]
          .discord_id,
        "456",
      );
    } finally {
      if (first) await first.end();
      if (second) await second.end();
      try {
        await admin.query('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
      } finally {
        await admin.end();
      }
    }
  },
);
