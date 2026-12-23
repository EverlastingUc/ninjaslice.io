import { schemaIsCurrent } from "./schema-status.mjs";
import { createServer } from "node:http";

export function healthStatus({ ready, database, stopping }) {
  return !stopping && ready && database ? 200 : 503;
}

export function createHealthServer(pool, getState, manifest) {
  return createServer(async (req, res) => {
    if (req.method !== "GET" || !["/live", "/ready"].includes(req.url)) {
      res.writeHead(404).end();
      return;
    }
    const state = getState();
    let database = false;
    if (req.url === "/ready" && !state.stopping && state.ready) {
      try {
        database = await schemaIsCurrent(pool, manifest);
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
