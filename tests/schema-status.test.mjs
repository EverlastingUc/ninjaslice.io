import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  loadMigrationManifest,
  schemaIsCurrent,
} from "../bot/schema-status.mjs";

test("migration manifest is ordered and contains checksums for the SQL files", async () => {
  const manifest = await loadMigrationManifest();
  assert.ok(manifest.length > 0);
  assert.deepEqual(
    manifest.map((entry) => entry.name),
    manifest.map((entry) => entry.name).sort(),
  );
  for (const entry of manifest)
    assert.equal(
      entry.checksum,
      createHash("sha256").update(entry.sql).digest("hex"),
    );
});

test("schema readiness requires every expected migration checksum", async () => {
  const manifest = [{ name: "001_example.sql", checksum: "abc" }];
  const pool = {
    query: async () => ({
      rows: [{ name: "001_example.sql", checksum: "abc" }],
    }),
  };
  assert.equal(await schemaIsCurrent(pool, manifest), true);
  assert.equal(
    await schemaIsCurrent(pool, [
      ...manifest,
      { name: "002_example.sql", checksum: "def" },
    ]),
    false,
  );
  assert.equal(
    await schemaIsCurrent(pool, [
      { name: "001_example.sql", checksum: "wrong" },
    ]),
    false,
  );
  assert.equal(await schemaIsCurrent(pool, []), false);
  await assert.rejects(() =>
    schemaIsCurrent(
      {
        query: async () => {
          throw Error("unavailable");
        },
      },
      manifest,
    ),
  );
});

test(
  "PostgreSQL migration ledger detects missing and changed checksums",
  {
    skip: !process.env.PG_TEST_DATABASE_URL,
  },
  async () => {
    const { default: pg } = await import("pg");
    const { randomUUID } = await import("node:crypto");
    const connectionString = process.env.PG_TEST_DATABASE_URL;
    const admin = new pg.Pool({ connectionString });
    const schema = "ns_schema_test_" + randomUUID().replaceAll("-", "");
    let pool;
    try {
      await admin.query('CREATE SCHEMA "' + schema + '"');
      pool = new pg.Pool({
        connectionString,
        options: "-c search_path=" + schema,
      });
      await pool.query(
        "CREATE TABLE ns_schema_migrations(name text PRIMARY KEY, checksum text NOT NULL)",
      );
      const manifest = await loadMigrationManifest();
      assert.equal(await schemaIsCurrent(pool, manifest), false);
      for (const entry of manifest)
        await pool.query(
          "INSERT INTO ns_schema_migrations(name,checksum) VALUES ($1,$2)",
          [entry.name, entry.checksum],
        );
      assert.equal(await schemaIsCurrent(pool, manifest), true);
      await pool.query(
        "UPDATE ns_schema_migrations SET checksum='changed' WHERE name=$1",
        [manifest[0].name],
      );
      assert.equal(await schemaIsCurrent(pool, manifest), false);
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
