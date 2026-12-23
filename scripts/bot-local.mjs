import EmbeddedPostgres from "embedded-postgres";
import { randomBytes } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";

const databaseOnly = process.argv.includes("--database-only");
if (!databaseOnly) {
  const missing = [
    "DISCORD_BOT_TOKEN",
    "DISCORD_APPLICATION_ID",
    "DISCORD_GUILD_ID",
  ].filter((key) => !process.env[key]);
  if (missing.length) {
    console.error("Fill these values in .env first: " + missing.join(", "));
    process.exit(1);
  }
}
const root = path.resolve(".ninja-local");
const data = path.join(root, "postgres");
const credentials = path.join(root, "credentials.json");
const exists = async (file) =>
  access(file).then(
    () => true,
    () => false,
  );
await mkdir(root, { recursive: true, mode: 0o700 });
let password;
if (await exists(credentials)) {
  password = JSON.parse(await readFile(credentials, "utf8")).password;
  if (!password) throw new Error("Invalid local database credentials file.");
} else {
  if (await exists(path.join(data, "PG_VERSION")))
    throw new Error(
      "Local database exists but credentials are missing. Restore credentials.json.",
    );
  password = randomBytes(24).toString("hex");
  await writeFile(credentials, JSON.stringify({ password }), {
    mode: 0o600,
    flag: "wx",
  });
}
const port = 55439;
const postgres = new EmbeddedPostgres({
  databaseDir: data,
  user: "ninja",
  password,
  port,
  persistent: true,
  authMethod: "scram-sha-256",
  autoRehydrateSymlinks: true,
  postgresFlags: [
    "-h",
    "127.0.0.1",
    ...(process.platform === "win32" ? [] : ["-c", "unix_socket_directories="]),
  ],
  onLog: () => {},
  onError: (message) =>
    console.error(String(message).replaceAll(password, "[redacted]")),
});
const env = {
  ...process.env,
  DATABASE_URL: `postgresql://ninja:${password}@127.0.0.1:${port}/postgres`,
};
let child;
let started = false;
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  child?.kill();
  if (started) await postgres.stop();
}
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    void stop().finally(() => {
      process.exitCode = 0;
    });
  });
}
function run(file) {
  return new Promise((resolve, reject) => {
    child = spawn(process.execPath, [file], { env, stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 || stopping
        ? resolve()
        : reject(new Error(file + " exited with code " + code)),
    );
  });
}
try {
  if (!(await exists(path.join(data, "PG_VERSION")))) {
    console.log("Initializing local PostgreSQL...");
    await postgres.initialise();
  }
  await postgres.start();
  started = true;
  console.log("Local PostgreSQL ready.");
  await run("bot/migrate.mjs");
  if (!databaseOnly && !stopping) {
    await run("bot/register.mjs");
    if (!stopping) await run("bot/index.mjs");
  }
} catch (error) {
  console.error(
    error?.message || "Local startup failed. Check that port 55439 is free.",
  );
  process.exitCode = 1;
} finally {
  await stop();
}
