import test from "node:test";
import assert from "node:assert/strict";
import {
  attackUpgradeCost,
  attackDamage,
  MAX_ATTACK_LEVEL,
} from "../bot/attack-levels.mjs";
test("attack costs grow quadratically from 250 shards", () => {
  assert.deepEqual(
    [1, 2, 3, 4].map(attackUpgradeCost),
    [250, 1000, 2250, 4000],
  );
  assert.equal(attackUpgradeCost(0), null);
  assert.equal(attackUpgradeCost(MAX_ATTACK_LEVEL), null);
});
test("damage uses the move level and leaves utility moves unchanged", () => {
  assert.equal(attackDamage(100, 1), 100);
  assert.equal(attackDamage(100, 2), 102);
  assert.equal(attackDamage(0, 20), 0);
  assert.throws(() => attackDamage(10, 0), RangeError);
});
