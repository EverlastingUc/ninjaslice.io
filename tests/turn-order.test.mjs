import test from "node:test";
import assert from "node:assert/strict";
import { newBattle, resolveTurn } from "../bot/game.mjs";
import { enableMoves, movesFor } from "../bot/moves.mjs";
import { enableOrder, advanceOrder, changeSpeed } from "../bot/turn-order.mjs";

const battle = (a, b = "water", kind = "duel") => ({
  ...enableMoves({ ...newBattle(kind), elements: [a, b], levels: [15, 15] }),
  moveVersion: 3,
});
const act = (s, action, evade = 99) =>
  resolveTurn(
    s,
    action,
    () => 0,
    () => evade,
  );

test("each player acts once per round, with alternating tie priority", () => {
  const s = enableOrder({ kind: "duel", turn: 0 });
  for (let round = 1; round <= 10; round++) {
    assert.equal(s.order.round, round);
    assert.equal(s.turn, (round - 1) % 2);
    const actors = [];
    for (let i = 0; i < 2; i++) {
      actors.push(s.turn);
      advanceOrder(s, s.turn);
    }
    assert.deepEqual(actors.sort(), [0, 1]);
  }
});

test("speed and slow affect only the next round and never grant extra turns", () => {
  const s = enableOrder({ kind: "duel", turn: 0 });
  changeSpeed(s, 0, 1);
  changeSpeed(s, 1, -1);
  advanceOrder(s, 0);
  assert.equal(s.turn, 1);
  advanceOrder(s, 1);
  assert.equal(s.turn, 0);
  assert.deepEqual(s.order.speed, [0, 0]);
  advanceOrder(s, 0);
  advanceOrder(s, 1);
  assert.equal(s.turn, 0);
  assert.equal(s.order.round, 3);
});

test("speed moves and slow hits are applied to the next duel round", () => {
  let s = act(battle("fire", "water"), "fire_flare_step");
  s = act(s, "focus");
  assert.equal(s.order.round, 2);
  assert.equal(s.turn, 0);
  s = act(s, "focus");
  s = act(s, "water_undertow");
  assert.equal(s.order.round, 3);
  assert.equal(s.turn, 1);
});

test("evasion consumes one attempt and preserves shields and marks on a miss", () => {
  let s = act(battle("water", "fire"), "water_current_step");
  const before = s.hp[0];
  s.effects.shield[0] = 10;
  s = act(s, "fire_ember_slash", 0);
  assert.equal(s.hp[0], before);
  assert.equal(s.effects.shield[0], 10);
  assert.equal(s.effects.burn[0], 0);
  assert.equal(s.order.evasion[0], false);
  assert.match(s.log, /evaded/);
});

test("evaded finishers do not consume their marks", () => {
  let s = act(battle("water", "fire"), "water_tidal_edge");
  while (s.turn === 1) s = act(s, "focus");
  s.order.evasion[1] = true;
  s = act(s, "water_moon_torrent", 0);
  assert.equal(s.moveState.marks[1].wet, 1);
  assert.match(s.log, /evaded/);
});

test("evasion failure consumes the charge and lets the hit land", () => {
  let s = act(battle("water", "fire"), "water_current_step");
  s = act(s, "attack", 99);
  assert.equal(s.hp[0], 88);
  assert.equal(s.order.evasion[0], false);
});

test("wild speed grants evasion and slow weakens one retaliation", () => {
  let fast = act(battle("fire", "water", "wild"), "fire_flare_step", 0);
  assert.equal(fast.hp[0], 100);
  assert.equal(fast.order.evasion[0], false);
  let slow = act(battle("water", "fire", "wild"), "water_undertow");
  assert.equal(slow.hp[0], 94);
  assert.equal(slow.order.slowGuard[1], false);
  assert.equal(slow.order.round, 2);
});

test("version one battles reject new moves and retain alternating turns", () => {
  let s = battle("water");
  s.moveVersion = 1;
  delete s.order;
  assert.equal(movesFor("water", 1).length, 4);
  assert.throws(() => act(s, "water_current_step"), /Invalid elemental move/);
  s = act(s, "focus");
  s = act(s, "focus");
  assert.equal(s.turn, 0);
});
