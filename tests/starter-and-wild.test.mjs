import test from "node:test";
import assert from "node:assert/strict";
import {
  starterForVillage,
  starterProgress,
  starterMultiplier,
} from "../bot/starters.mjs";
import { levelStart } from "../bot/progression.mjs";
import { wildRoster, wildPool, pickWild } from "../bot/wild-roster.mjs";
import { soundCues, soundFile } from "../bot/sound-cues.mjs";
import { readFileSync } from "node:fs";

test("village determines the starter and evolution boundaries", () => {
  assert.equal(starterForVillage("aquamarine").stages[0], "Tidali");
  assert.equal(starterForVillage("unknown"), null);
  const at = (level, transformed = false) =>
    starterProgress({
      village: "aquamarine",
      xp: levelStart(level),
      starter_transformed: transformed,
    });
  assert.equal(at(15).name, "Tidali");
  assert.equal(at(16).name, "Aquarion");
  assert.equal(at(36).name, "Tidalisk");
  assert.equal(at(99, true).transformed, false);
  assert.equal(at(100, true).name, "Monster Tidalisk");
  assert.equal(
    starterMultiplier({
      village: "aquamarine",
      xp: levelStart(100),
      starter_transformed: true,
    }),
    1.1,
  );
});

test("normal creatures are shared and elemental creatures stay local", () => {
  assert.equal(wildRoster.length, 20);
  assert.equal(new Set(wildRoster.map((e) => e.id)).size, 20);
  for (const home of [
    "aquamarine",
    "flamecrest",
    "verdantia",
    "voltaris",
    "frostheim",
    "stonehaven",
    "cloudspire",
    "ironhold",
  ]) {
    const pool = wildPool(home);
    assert.equal(pool.filter((e) => e.type === "normal").length, 4);
    assert.equal(pool.filter((e) => e.type !== "normal").length, 2);
    assert.equal(pickWild(home, () => 0).type, "normal");
    assert.equal(pickWild(home, () => 0.9).village, home);
  }
});

test("sound cues resolve to valid local WAV assets", () => {
  for (const cue of soundCues) {
    const data = readFileSync(soundFile(cue.id).path);
    assert.equal(data.toString("ascii", 0, 4), "RIFF");
    assert.equal(data.toString("ascii", 8, 12), "WAVE");
  }
  assert.throws(() => soundFile("../secret"));
});

test("damage scales with high-level HP without changing early-game damage", async () => {
  const { scaledDamage } = await import("../bot/combat-scaling.mjs");
  assert.equal(scaledDamage(20, 3), 20);
  assert.ok(scaledDamage(20, 100000) > scaledDamage(20, 100));
  assert.equal(scaledDamage(0, 100000), 0);
  assert.equal(scaledDamage(20, 3, 1.1), 22);
});
