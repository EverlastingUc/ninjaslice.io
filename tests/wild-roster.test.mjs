import test from "node:test";
import assert from "node:assert/strict";
import { enemies, enemyDamage, encounter } from "../bot/encounters.mjs";
import {
  chooseEnemyIntent,
  startEnemyAI,
  advanceEnemyAI,
} from "../bot/enemy-ai.mjs";
test("wild species have unique IDs, valid stats and Discord choices fit", () => {
  assert.equal(enemies.length, 42);
  assert.equal(new Set(enemies.map((e) => e.id)).size, enemies.length);
  assert.ok(enemies.length > 25); // /explore uses autocomplete with a 25-result limit.
  for (const e of enemies) {
    assert.equal(encounter(e.id), e);
    assert.ok(e.baseHp > 0 && e.baseHit > 0);
    if (e.signature) assert.ok(e.signature.name && e.signature.bonus > 0);
  }
});
test("species signatures are telegraphed and apply only after charging", () => {
  const e = encounter("tidefin_drake");
  const s = startEnemyAI({
    version: 2,
    enemyPattern: e.pattern,
    enemyBaseHit: e.baseHit,
    enemySignature: e.signature,
  });
  assert.equal(chooseEnemyIntent(s), "charge");
  assert.equal(
    enemyDamage(s, () => 0),
    9,
  );
  s.enemyAI.intent = "charge";
  assert.equal(advanceEnemyAI(s, 8).damage, 0);
  assert.equal(advanceEnemyAI(s, 8).damage, 12);
});
