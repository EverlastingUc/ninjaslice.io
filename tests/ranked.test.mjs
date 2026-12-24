import test from "node:test";
import assert from "node:assert/strict";
import {
  rankName,
  ratingChange,
  ratingWindow,
  compatible,
} from "../bot/rank-rules.mjs";
import { commands } from "../bot/commands.mjs";
test("rating changes reward upsets and respect rank thresholds", () => {
  assert.equal(ratingChange(1000, 1000), 16);
  assert.ok(ratingChange(800, 1200) > ratingChange(1200, 800));
  assert.throws(() => ratingChange(-1, 1000));
  assert.equal(rankName(1900, 4), "Provisional");
  assert.equal(rankName(100000, 5), "Kage");
  assert.equal(rankName(999, 5), "Initiate");
});
test("matching expands gradually and respects both players' windows", () => {
  const now = Date.parse("2026-12-23T12:00:00Z");
  const a = { rating: 1000, joined_at: new Date(now - 180000) };
  const b = { rating: 1300, joined_at: new Date(now) };
  assert.equal(ratingWindow(180000), 350);
  assert.equal(ratingWindow(900000), 500);
  assert.equal(compatible(a, b, now), false);
  assert.equal(compatible(a, { ...b, joined_at: a.joined_at }, now), true);
});
test("ranked commands are registered", () => {
  assert.deepEqual(
    commands.find((c) => c.name === "ranked").options.map((o) => o.name),
    ["join", "status", "cancel"],
  );
  assert.ok(commands.some((c) => c.name === "leaderboard"));
});
