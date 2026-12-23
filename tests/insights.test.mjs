import test from "node:test";
import assert from "node:assert/strict";
import { pageNumber } from "../bot/insights.mjs";
import { enemyDamage, encounter } from "../bot/encounters.mjs";
import { createTelemetry } from "../bot/telemetry.mjs";
import { quests, questPeriod } from "../bot/quests.mjs";

test("history pagination is bounded", () => {
  assert.equal(pageNumber(1), 1);
  for (const n of [0, -1, 1.2, 1001]) assert.throws(() => pageNumber(n));
});
test("enemy patterns and weekly resets", () => {
  assert.equal(encounter("unknown"), null);
  assert.equal(
    enemyDamage({ enemyPattern: "aggressive", version: 0 }, () => 0),
    10,
  );
  assert.equal(
    enemyDamage({ enemyPattern: "defensive", version: 0 }, () => 0),
    6,
  );
  const q = quests.find((q) => q.weekly);
  assert.equal(
    questPeriod(q, new Date("2027-01-03T12:00:00Z")),
    "week:2026-12-28",
  );
});
test("telemetry contains aggregate counts only", () => {
  const lines = [];
  const t = createTelemetry(
    (l) => lines.push(l),
    () => 0,
  );
  t.record(10, false);
  t.record(30, true);
  t.flush();
  t.flush();
  assert.equal(lines.length, 1);
  assert.equal(JSON.parse(lines[0]).mean_ms, 20);
});
