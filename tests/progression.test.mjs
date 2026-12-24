import test from "node:test";
import assert from "node:assert/strict";
import {
  levelForXp,
  xpWithinLevel,
} from "../dist/modules/domain/progression.js";
test("level and progress at boundaries", () => {
  for (const [xp, level, progress] of [
    [0, 1, 0],
    [99, 1, 99],
    [100, 2, 0],
    [201, 2, 101],
    [300, 3, 0],
    [599, 3, 299],
    [600, 4, 0],
  ]) {
    assert.equal(levelForXp(xp), level);
    assert.equal(xpWithinLevel(xp), progress);
  }
});
test("invalid XP is rejected", () => {
  for (const xp of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => levelForXp(xp), RangeError);
    assert.throws(() => xpWithinLevel(xp), RangeError);
  }
});
