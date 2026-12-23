import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHealthServer, healthStatus } from "../bot/health.mjs";

test("readiness requires Discord and database availability", () => {
  assert.equal(healthStatus({ ready: true, database: true }), 200);
  assert.equal(healthStatus({ ready: false, database: true }), 503);
  assert.equal(healthStatus({ ready: true, database: false }), 503);
  assert.equal(
    healthStatus({ ready: true, database: true, stopping: true }),
    503,
  );
});
test("health endpoints report failures without exposing errors", async () => {
  const state = { ready: false, stopping: false };
  let fail = false;
  let checksum = "expected";
  const server = createHealthServer(
    {
      query: async () => {
        if (fail) throw Error("secret");
        return { rows: [{ name: "001_test.sql", checksum }] };
      },
    },
    () => state,
    [{ name: "001_test.sql", checksum: "expected" }],
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  try {
    assert.equal((await globalThis.fetch(base + "/live")).status, 200);
    assert.equal((await globalThis.fetch(base + "/ready")).status, 503);
    state.ready = true;
    assert.equal((await globalThis.fetch(base + "/ready")).status, 200);
    checksum = "outdated";
    assert.equal((await globalThis.fetch(base + "/ready")).status, 503);
    checksum = "expected";
    fail = true;
    const res = await globalThis.fetch(base + "/ready");
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false });
    assert.equal((await globalThis.fetch(base + "/unknown")).status, 404);
    state.stopping = true;
    assert.equal((await globalThis.fetch(base + "/live")).status, 503);
  } finally {
    server.close();
  }
});
