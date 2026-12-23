import { readFile } from "node:fs/promises";
import { createPool } from "./db.mjs";
const pool = createPool();
try {
  const sql = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(74129061)");
    await client.query(sql);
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
