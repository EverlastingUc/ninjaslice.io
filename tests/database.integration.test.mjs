import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { createStore } from "../bot/db.mjs";

test(
  "PostgreSQL profiles, concurrent claims and battles",
  {
    skip: !process.env.PG_TEST_DATABASE_URL,
  },
  async () => {
    const admin = new pg.Pool({
      connectionString: process.env.PG_TEST_DATABASE_URL,
    });
    const schema = "ns_test_" + randomUUID().replaceAll("-", "");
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
      const store = createStore(pool);
      await store.setup("111", "aquamarine", "Aiko", "Ren");
      await store.setup("222", "flamecrest", "Mira", "Kai");
      assert.equal(
        await store.setup("111", "verdantia", "Sora", "Hayato"),
        null,
      );
      const claims = await Promise.all(
        Array.from({ length: 8 }, () => store.claim("111", "daily")),
      );
      assert.equal(claims.filter(Boolean).length, 1);
      const wild = await store.begin("111");
      await assert.rejects(() => store.begin("111"));
      let battle = wild;
      while (battle.status === "active") {
        battle = await store.act(
          battle.id,
          "111",
          battle.state.version,
          "attack",
        );
      }
      assert.equal(battle.winner, "111");
      const duel = await store.begin("111", "222");
      await assert.rejects(() => store.respond(duel.id, "111", true));
      battle = await store.respond(duel.id, "222", true);
      await assert.rejects(() => store.act(battle.id, "222", 0, "attack"));
      while (battle.status === "active") {
        battle = await store.act(
          battle.id,
          battle.state.turn === 0 ? "111" : "222",
          battle.state.version,
          "attack",
        );
      }
      await assert.rejects(() => store.act(battle.id, "111", 0, "attack"));
    } finally {
      if (pool) await pool.end();
      try {
        await admin.query('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
      } finally {
        await admin.end();
      }
    }
  },
);
