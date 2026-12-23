import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { setTimeout, clearTimeout } from "node:timers";

export async function loadMigrationManifest() {
  const directory = new URL("./migrations/", import.meta.url);
  const names = (await readdir(directory))
    .filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name))
    .sort();
  if (!names.length) throw new Error("No database migrations found.");
  return Promise.all(
    names.map(async (name) => {
      const sql = await readFile(new URL(name, directory), "utf8");
      return {
        name,
        sql,
        checksum: createHash("sha256").update(sql).digest("hex"),
      };
    }),
  );
}

export async function schemaIsCurrent(pool, manifest) {
  if (!Array.isArray(manifest) || !manifest.length) return false;
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error("Database readiness timed out.")),
        3000,
      );
    });
    const result = await Promise.race([
      pool.query({
        text: "SELECT name,checksum FROM ns_schema_migrations WHERE name=ANY($1::text[])",
        values: [manifest.map((entry) => entry.name)],
        query_timeout: 3000,
      }),
      timeout,
    ]);
    const applied = new Map(result.rows.map((row) => [row.name, row.checksum]));
    return manifest.every(
      (entry) => applied.get(entry.name) === entry.checksum,
    );
  } finally {
    clearTimeout(timer);
  }
}
