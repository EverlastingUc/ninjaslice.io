export function createTelemetry(
  write = (line) => console.log(line),
  now = Date.now,
) {
  let count = 0,
    failures = 0,
    elapsed = 0;
  return {
    record(ms, failed) {
      count++;
      elapsed += Math.max(0, ms);
      if (failed) failures++;
    },
    flush() {
      if (!count) return;
      write(
        JSON.stringify({
          event: "interaction_metrics",
          count,
          failures,
          mean_ms: Math.round(elapsed / count),
          at: new Date(now()).toISOString(),
        }),
      );
      count = 0;
      failures = 0;
      elapsed = 0;
    },
  };
}
