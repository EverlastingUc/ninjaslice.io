import test from "node:test";
import assert from "node:assert/strict";
import { quests, items, questPeriod } from "../bot/quests.mjs";
import { commands } from "../bot/commands.mjs";
test("quest definitions have unique ids and valid item rewards", () => {
  assert.equal(new Set(quests.map((q) => q.id)).size, quests.length);
  for (const q of quests) {
    assert.ok(items[q.item]);
    assert.ok(Number.isInteger(q.target) && q.target > 0);
    assert.ok(q.xp >= 0 && q.coins >= 0);
  }
});
test("daily quests reset at UTC midnight and one-time quests do not", () => {
  const daily = quests.find((q) => q.daily),
    once = quests.find((q) => !q.daily && !q.weekly);
  assert.equal(
    questPeriod(daily, new Date("2026-12-23T23:59:59Z")),
    "2026-12-23",
  );
  assert.equal(
    questPeriod(daily, new Date("2026-12-24T00:00:00Z")),
    "2026-12-24",
  );
  assert.equal(questPeriod(once, new Date("2026-12-24T00:00:00Z")), "once");
  assert.throws(() => questPeriod(daily, new Date("invalid")));
});
test("quest claim choices match the registry", () => {
  const command = commands.find((c) => c.name === "quest");
  assert.deepEqual(
    command.options[0].options[0].choices.map((c) => c.value),
    quests.map((q) => q.id),
  );
});

test("weekly quests reset on Monday UTC", () => {
  const weekly = quests.find((q) => q.weekly);
  assert.equal(
    questPeriod(weekly, new Date("2026-12-27T23:59:59Z")),
    "week:2026-12-21",
  );
  assert.equal(
    questPeriod(weekly, new Date("2026-12-28T00:00:00Z")),
    "week:2026-12-28",
  );
});
