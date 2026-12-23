import { createServer } from "node:http";

export function healthStatus({ ready, database, stopping }) {
  return !stopping && ready && database ? 200 : 503;
}

export function createHealthServer(pool, getState) {
  return createServer(async (req, res) => {
    if (req.method !== "GET" || !["/live", "/ready"].includes(req.url)) {
      res.writeHead(404).end();
      return;
    }
    const state = getState();
    let database = false;
    if (req.url === "/ready" && !state.stopping && state.ready) {
      try {
        await pool.query({ text: "SELECT 1", query_timeout: 3000 });
        database = true;
      } catch {
        database = false;
      }
    }
    const status =
      req.url === "/live"
        ? state.stopping
          ? 503
          : 200
        : healthStatus({ ...state, database });
    res.writeHead(status, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify({ ok: status === 200 }));
  });
}
