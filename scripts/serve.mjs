import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
]);
const port = Number(process.env.PORT ?? 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error("Invalid PORT");
createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405).end();
    return;
  }
  const route = files.get(
    new URL(request.url ?? "/", "http://localhost").pathname,
  );
  if (!route) {
    response.writeHead(404).end("Not found");
    return;
  }
  try {
    const body = await readFile(resolve(route[0]));
    response.writeHead(200, {
      "Content-Type": route[1],
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(500).end("Unable to read file");
  }
}).listen(port, "127.0.0.1", () =>
  console.log("NinjaSlice: http://127.0.0.1:" + port),
);
