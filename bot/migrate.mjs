import { readFile } from "node:fs/promises";
import { createPool } from "./db.mjs";
import { loadMigrationManifest } from "./schema-status.mjs";
const pool = createPool();
try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(74129061)");
    await client.query(
      await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS ns_schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    await client.query(
      "ALTER TABLE ns_schema_migrations ENABLE ROW LEVEL SECURITY",
    );
    for (const { name, sql, checksum } of await loadMigrationManifest()) {
      const existing = await client.query(
        "SELECT checksum FROM ns_schema_migrations WHERE name=$1",
        [name],
      );
      if (existing.rowCount) {
        if (existing.rows[0].checksum !== checksum)
          throw new Error("Applied migration changed: " + name);
        continue;
      }
      await client.query(sql);
      await client.query(
        "INSERT INTO ns_schema_migrations(name,checksum) VALUES ($1,$2)",
        [name, checksum],
      );
    }
    await client.query("COMMIT");
    console.log("NinjaSlice schema ready.");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
