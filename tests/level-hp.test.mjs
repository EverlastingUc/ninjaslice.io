import test from "node:test";
import assert from "node:assert/strict";
import { maxHpForLevel } from "../bot/progression.mjs";
import { newBattle, resolveItem } from "../bot/game.mjs";
import { guardianTurn } from "../bot/world-store.mjs";

test("HP grows by ten percent of base per level", () => {
  assert.equal(maxHpForLevel(1), 100);
  assert.equal(maxHpForLevel(2), 110);
  assert.equal(maxHpForLevel(10), 190);
  assert.equal(maxHpForLevel(3, 60), 72);
  assert.equal(maxHpForLevel(3, 1000), 1200);
  assert.throws(() => maxHpForLevel(0), RangeError);
});

test("healing respects the battle's snapshotted maximum", () => {
  const battle = newBattle("wild");
  battle.maxHp[0] = 150;
  battle.hp[0] = 140;
  const healed = resolveItem(
    battle,
    "field_tonic",
    () => 0,
    () => 99,
  );
  assert.ok(healed.hp[0] <= 150);
  assert.throws(() => resolveItem({ ...battle, hp: [150, 60] }, "field_tonic"));
  const guardian = guardianTurn(
    {
      hp: 1180,
      playerMaxHp: 1200,
      enemyHp: 3000,
      maxHp: 3000,
      energy: 60,
      turn: 0,
      level: 3,
    },
    "tonic",
  );
  assert.ok(guardian.hp <= 1200);
  assert.ok(guardian.hp > 1000);
});
