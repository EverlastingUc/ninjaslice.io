import test from "node:test";
import assert from "node:assert/strict";
import { transaction } from "../bot/db.mjs";

test("retry explicit transaction aborts and release each connection", async () => {
  let attempts = 0,
    releases = 0;
  const queries = [];
  const pool = {
    async connect() {
      return {
        async query(sql) {
          queries.push(sql);
        },
        release() {
          releases++;
        },
      };
    },
  };
  const result = await transaction(pool, async () => {
    if (++attempts === 1)
      throw Object.assign(new Error("deadlock"), { code: "40P01" });
    return 42;
  });
  assert.equal(result, 42);
  assert.equal(releases, 2);
  assert.deepEqual(queries, ["BEGIN", "ROLLBACK", "BEGIN", "COMMIT"]);
});
test("do not retry an ambiguous commit failure", async () => {
  let commits = 0;
  const pool = {
    async connect() {
      return {
        async query(sql) {
          if (sql === "COMMIT") {
            commits++;
            throw new Error("connection lost");
          }
        },
        release() {},
      };
    },
  };
  await assert.rejects(
    () => transaction(pool, async () => 1),
    /connection lost/,
  );
  assert.equal(commits, 1);
});
