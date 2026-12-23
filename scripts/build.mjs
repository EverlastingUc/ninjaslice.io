import { copyFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const destination = resolve("dist");
await mkdir(destination, { recursive: true });
for (const file of ["index.html", "styles.css", "app.js"]) {
  await copyFile(resolve(file), resolve(destination, file));
}
console.log("Static prototype copied to dist/");
