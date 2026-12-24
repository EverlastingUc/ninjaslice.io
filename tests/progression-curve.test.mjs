import test from "node:test";
import assert from "node:assert/strict";
import { levelInfo, levelStart } from "../bot/progression.mjs";
import {
  movesFor,
  requiredLevel,
  enableMoves,
  moveCooldown,
  moveById,
} from "../bot/moves.mjs";
import { newBattle, resolveTurn } from "../bot/game.mjs";
import { RANKS, rankName } from "../bot/rank-rules.mjs";

test("XP requirements grow and exact boundaries retain progress", () => {
  for (let l = 1; l <= 100; l++) {
    const start = levelStart(l);
    assert.equal(levelInfo(start).level, l);
    assert.equal(levelInfo(start).required, BigInt(100 * l));
    assert.equal(
      levelInfo(levelStart(l + 1) - 1n).progress,
      BigInt(100 * l - 1),
    );
  }
  for (const bad of [-1, NaN, 1.5, "bad"]) assert.throws(() => levelInfo(bad));
});
test("element moves unlock at the specified levels and finishers have longer cooldown", () => {
  assert.equal(movesFor("water", 3, 1).length, 1);
  assert.equal(movesFor("water", 3, 5).length, 3);
  assert.equal(movesFor("water", 3, 15).length, 5);
  assert.equal(requiredLevel(moveById("water_moon_torrent")), 15);
  const low = enableMoves({
    ...newBattle("wild"),
    elements: ["water"],
    levels: [1],
  });
  assert.throws(
    () =>
      resolveTurn({ ...low, moveVersion: 3 }, "water_moon_torrent", () => 0),
    /Invalid elemental move/,
  );
  const high = enableMoves({
    ...newBattle("wild"),
    elements: ["water"],
    levels: [15],
  });
  const after = resolveTurn(
    { ...high, moveVersion: 3 },
    "water_moon_torrent",
    () => 0,
  );
  assert.equal(moveCooldown(after, 0, "water_moon_torrent"), 8);
});
test("twenty ranks end at Kage 100000", () => {
  assert.equal(RANKS.length, 20);
  for (const [minimum, name] of RANKS) assert.equal(rankName(minimum, 5), name);
  assert.equal(rankName(99999, 5), "Supreme Shinobi");
  assert.equal(rankName(100000, 4), "Provisional");
});
