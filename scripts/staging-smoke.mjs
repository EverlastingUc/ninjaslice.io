const base = process.env.HEALTH_URL;
if (!base) throw new Error("Set HEALTH_URL to the staging health origin.");
for (const path of ["/live", "/ready"]) {
  const response = await globalThis.fetch(new URL(path, base), {
    signal: globalThis.AbortSignal.timeout(5000),
  });
  const body = await response.json();
  if (response.status !== 200 || body.ok !== true)
    throw new Error(path + " failed: " + response.status);
  console.log(path + " passed");
}
