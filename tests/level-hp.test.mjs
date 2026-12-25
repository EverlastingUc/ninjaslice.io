import test from "node:test";
import assert from "node:assert/strict";
import { maxHpForLevel, levelInfo, levelStart } from "../bot/progression.mjs";
import { newBattle, resolveItem } from "../bot/game.mjs";
import { guardianTurn } from "../bot/world-store.mjs";

test("HP follows the same deterministic curve for every player", () => {
  assert.equal(maxHpForLevel(1), 100);
  assert.equal(maxHpForLevel(2), 120);
  assert.equal(maxHpForLevel(3), 320);
  assert.equal(maxHpForLevel(4), 700);
  assert.ok(Number.isSafeInteger(maxHpForLevel(100000)));
  assert.throws(() => maxHpForLevel(100001), RangeError);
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

test("level is capped even with excess XP", () => {
  assert.deepEqual(levelInfo(levelStart(100000) + 999999999n), {
    level: 100000,
    progress: 0n,
    required: 0n,
  });
  assert.equal(levelInfo(levelStart(100000) - 1n).level, 99999);
});
