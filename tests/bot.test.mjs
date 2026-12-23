import test from "node:test";
import assert from "node:assert/strict";
import {
  villages,
  guides,
  fighters,
  validSetup,
  rewardPeriod,
  level,
  newBattle,
  resolveTurn,
} from "../bot/game.mjs";
import { commands } from "../bot/commands.mjs";
test("starter combinations and invalid selections", () => {
  for (const v of villages)
    for (const g of guides)
      for (const f of fighters) assert.equal(validSetup(v.id, g, f), true);
  assert.equal(validSetup("unknown", "Aiko", "Ren"), false);
});
test("UTC reward periods cross boundaries", () => {
  assert.equal(rewardPeriod("daily", "2026-12-23T23:59:59Z"), "2026-12-23");
  assert.equal(rewardPeriod("weekly", "2027-01-03T12:00:00Z"), "2026-12-28");
  assert.equal(rewardPeriod("weekly", "2027-01-04T00:00:00Z"), "2027-01-04");
  assert.equal(rewardPeriod("monthly", "2027-01-01T00:00:00Z"), "2027-01");
  assert.equal(rewardPeriod("yearly", "2027-01-01T00:00:00Z"), "2027");
  assert.throws(() => rewardPeriod("bad"));
});
test("wild actions resolve without mutating input", () => {
  const initial = newBattle("wild");
  const guard = resolveTurn(initial, "guard", () => 0);
  assert.equal(initial.hp[0], 100);
  assert.equal(guard.hp[0], 96);
  const skill = resolveTurn(initial, "skill", () => 0);
  assert.equal(skill.energy[0], 20);
  assert.equal(skill.hp[1], 40);
  assert.throws(() => resolveTurn({ ...initial, energy: [0, 30] }, "skill"));
});
test("duel turns and guards", () => {
  const initial = newBattle("duel");
  const guard = resolveTurn(initial, "guard", () => 0);
  assert.equal(guard.turn, 1);
  const hit = resolveTurn(guard, "attack", () => 0);
  assert.equal(hit.hp[0], 95);
  assert.equal(hit.guards[0], false);
  assert.equal(hit.turn, 0);
  assert.equal(hit.version, 2);
  assert.throws(() => resolveTurn(hit, "invalid"));
});
test("commands are unique and progression is validated", () => {
  assert.equal(new Set(commands.map((c) => c.name)).size, commands.length);
  for (const name of [
    "start",
    "profile",
    "daily",
    "weekly",
    "monthly",
    "yearly",
    "wild",
    "battle",
  ])
    assert.ok(commands.some((c) => c.name === name));
  assert.equal(level(100), 2);
  assert.throws(() => level(-1));
});
