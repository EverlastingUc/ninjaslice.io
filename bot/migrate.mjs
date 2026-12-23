import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createPool } from "./db.mjs";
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
    const dir = new URL("./migrations/", import.meta.url);
    for (const name of (await readdir(dir))
      .filter((n) => /^\d+_[a-z0-9_]+\.sql$/.test(n))
      .sort()) {
      const sql = await readFile(new URL(name, dir), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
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
