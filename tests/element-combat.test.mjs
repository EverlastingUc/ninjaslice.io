import test from "node:test";
import assert from "node:assert/strict";
import { newBattle, resolveTurn, resolveItem } from "../bot/game.mjs";

const battle = (a, b = "water", kind = "duel") => ({
  ...newBattle(kind),
  elements: [a, b],
});
const hit = (state, action = "skill") => resolveTurn(state, action, () => 0);

test("Water shield absorbs one hit after guard without stacking", () => {
  let s = hit(battle("water"));
  assert.equal(s.effects.shield[0], 4);
  s = hit(s, "guard");
  s = hit(s, "guard");
  assert.equal(s.effects.shield[0], 4);
  s = hit(s, "attack");
  assert.equal(s.hp[0], 99);
  assert.equal(s.effects.shield[0], 0);
  assert.equal(s.guards[0], false);
});

test("Fire burns on target turns and refreshes without stacking", () => {
  let s = hit(battle("fire"));
  assert.equal(s.effects.burn[1], 2);
  s = hit(s, "guard");
  assert.equal(s.hp[1], 77);
  assert.equal(s.effects.burn[1], 1);
  s = hit(s);
  assert.equal(s.effects.burn[1], 2);
  s = hit(s, "focus");
  s = hit(s, "focus");
  s = hit(s, "focus");
  assert.equal(s.effects.burn[1], 0);
});

test("Lethal burn resolves before the affected player acts", () => {
  let s = hit(battle("fire"));
  s.hp[1] = 2;
  const next = hit(s);
  assert.equal(next.hp[1], 0);
  assert.equal(next.energy[1], 30);
  assert.equal(next.version, s.version + 1);
  assert.equal(s.hp[1], 2);
});

test("Electric charge is consumed by the next hit and can be refreshed", () => {
  let s = hit(battle("electric"));
  assert.equal(s.effects.charge[0], true);
  s = hit(s, "focus");
  s = hit(s, "attack");
  assert.equal(s.hp[1], 64);
  assert.equal(s.effects.charge[0], false);
  s = hit(s, "focus");
  s = hit(s);
  assert.equal(s.effects.charge[0], true);
});

test("Grass healing is capped and never revives", () => {
  let s = battle("grass");
  s.hp[0] = 97;
  s = hit(s);
  assert.equal(s.hp[0], 100);
  s = hit(s, "attack");
  s = hit(s);
  assert.equal(s.hp[0], 93);
  assert.throws(() => hit({ ...s, hp: [0, 50] }));
});

test("Wild burn ticks during item turns and can defeat an enemy", () => {
  let s = hit(battle("fire", null, "wild"));
  assert.equal(s.hp[1], 37);
  assert.equal(s.effects.burn[1], 1);
  s.hp[1] = 2;
  const next = resolveItem(s, "field_tonic", () => 0);
  assert.equal(next.hp[1], 0);
  assert.equal(next.effects.burn[1], 0);
  assert.match(next.log, /defeated by burn/);
});

test("Legacy battles remain playable without elemental effects", () => {
  const s = hit(newBattle("duel"));
  assert.equal(s.hp[1], 80);
  assert.deepEqual(s.effects.shield, [0, 0]);
});
