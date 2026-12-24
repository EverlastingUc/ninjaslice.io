import test from "node:test";
import assert from "node:assert/strict";
import { newBattle, resolveTurn, resolveItem } from "../bot/game.mjs";
import {
  moves,
  movesFor,
  moveById,
  moveCooldown,
  enableMoves,
  describeMove,
} from "../bot/moves.mjs";

const battle = (element, kind = "duel") => ({
  ...enableMoves({
    ...newBattle(kind),
    elements: [element, "water"],
    levels: [15, 15],
  }),
  moveVersion: 3,
});
const act = (s, action) => resolveTurn(s, action, () => 0);
const passOpponent = (s) => {
  while (s.turn === 1) s = act(s, "focus");
  return s;
};

test("move registry has unique IDs, valid costs and complete element sets", () => {
  assert.equal(new Set(moves.map((m) => m.id)).size, moves.length);
  for (const element of ["water", "fire", "electric", "grass"]) {
    assert.equal(movesFor(element).length, 5);
    for (const m of movesFor(element)) {
      assert.equal(moveById(m.id), m);
      assert.ok(m.cost > 0 && m.cooldown > 0 && m.damage >= 0);
      assert.match(describeMove(m), /energy · cooldown/);
    }
  }
});

test("cooldowns count only the user's following turns", () => {
  let s = act(battle("water"), "water_tidal_edge");
  assert.equal(s.energy[0], 22);
  assert.equal(moveCooldown(s, 0, "water_tidal_edge"), 2);
  s = passOpponent(s);
  assert.throws(() => act(s, "water_tidal_edge"), /cooldown/);
  s = passOpponent(act(s, "focus"));
  assert.equal(moveCooldown(s, 0, "water_tidal_edge"), 1);
  s = passOpponent(act(s, "focus"));
  assert.equal(moveCooldown(s, 0, "water_tidal_edge"), 0);
  assert.doesNotThrow(() => act(s, "water_tidal_edge"));
});

test("moves enforce element ownership, energy and valid IDs", () => {
  const s = battle("fire");
  assert.throws(() => act(s, "water_mist_guard"), /Invalid elemental move/);
  assert.throws(() => act(s, "unknown"), /Invalid elemental move/);
  assert.throws(
    () => act({ ...s, energy: [7, 30] }, "fire_ember_slash"),
    /energy/,
  );
  assert.equal(s.moveState.turns[0], 0);
});

test("finishers consume marks and gain bonus damage", () => {
  const pairs = [
    ["water", "water_tidal_edge", "water_moon_torrent"],
    ["fire", "fire_ember_slash", "fire_solar_rend"],
    ["electric", "electric_arc_fang", "electric_storm_break"],
    ["grass", "grass_thorn_edge", "grass_wild_crown"],
  ];
  for (const [element, opener, finisher] of pairs) {
    const opened = passOpponent(act(battle(element), opener));
    const before = opened.hp[1];
    const finished = act(opened, finisher);
    assert.equal(before - finished.hp[1], moveById(finisher).damage + 5);
    assert.deepEqual(finished.moveState.marks[1], {});
    assert.equal(finished.effects.burn[1], 0);
  }
});

test("utility moves clamp healing and shield without stacking", () => {
  let s = battle("grass");
  s.hp[0] = 94;
  s = act(s, "grass_verdant_bloom");
  assert.equal(s.hp[0], 100);
  let w = act(battle("water"), "water_mist_guard");
  assert.equal(w.effects.shield[0], 10);
  w = act(w, "water_tidal_edge");
  assert.equal(w.effects.shield[0], 0);
});

test("marks expire and item turns advance cooldowns", () => {
  let s = act(battle("water", "wild"), "water_tidal_edge");
  assert.equal(s.moveState.marks[1].wet, 2);
  s = resolveItem(s, "field_tonic", () => 0);
  assert.equal(s.moveState.marks[1].wet, 1);
  assert.equal(moveCooldown(s, 0, "water_tidal_edge"), 1);
});

test("legacy battles retain the original skill protocol", () => {
  const s = act(newBattle("duel"), "skill");
  assert.equal(s.energy[0], 20);
  assert.equal(s.hp[1], 80);
});
