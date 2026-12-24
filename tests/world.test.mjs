import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  allRegions,
  elements,
  findPlace,
  placesFor,
  recipes,
  relic,
  worldItems,
} from "../bot/world-data.mjs";
import { guardianTurn } from "../bot/world-store.mjs";
import { movesFor, requiredLevel, enableMoves } from "../bot/moves.mjs";
import { newBattle, resolveTurn } from "../bot/game.mjs";
import { fangFile, worldMap } from "../bot/world-discord.mjs";
import { commands } from "../bot/commands.mjs";

test("world has unique accessible places, cities, relics and artwork", () => {
  assert.equal(elements.length, 8);
  assert.equal(Object.keys(allRegions).length, 11);
  const places = Object.keys(allRegions).flatMap(placesFor);
  assert.equal(new Set(places.map((p) => p.id)).size, places.length);
  assert.equal(places.filter((p) => p.kind === "city").length, 24);
  for (const p of places) assert.equal(findPlace(p.id).id, p.id);
  for (const e of elements) assert.ok(worldItems[relic(e)]);
  for (const recipe of Object.values(recipes)) {
    assert.ok(findPlace(recipe.place));
    assert.ok(worldItems[recipe.output]);
    for (const item of Object.keys(recipe.input)) assert.ok(worldItems[item]);
  }
  for (const e of Object.keys(allRegions)) {
    assert.ok(
      existsSync(
        fileURLToPath(
          new URL("../bot/assets/fangs/" + e + ".webp", import.meta.url),
        ),
      ),
    );
    assert.ok(fangFile(e));
  }
  assert.ok(
    worldMap({ place: null }, "dragon").embeds[0].description.includes(
      "dragon_ruins_old_temple",
    ),
  );
  assert.ok(commands.some((c) => c.name === "world"));
});

test("new moves use gated Fang, Ball, Beam and three normal attacks", () => {
  for (const e of Object.keys(allRegions)) {
    const moves = movesFor(e, 4, 15);
    assert.equal(moves.length, 6);
    assert.equal(movesFor(e, 4, 1).length, 2);
    assert.equal(requiredLevel(moves.find((m) => m.id.endsWith("_beam"))), 15);
    const state = enableMoves({
      ...newBattle("wild"),
      elements: [e],
      levels: [15],
    });
    const next = resolveTurn(state, e + "_ritual_fang", () => 0);
    assert.equal(next.lastFangElement, e);
    assert.throws(
      () => resolveTurn(state, "water_tidal_edge", () => 0),
      /Invalid elemental move/,
    );
  }
});

test("guardian actions consume turns, cap healing and reject invalid actions", () => {
  const s = {
    hp: 900,
    enemyHp: 100000,
    maxHp: 100000,
    energy: 30,
    turn: 0,
    level: 10,
    kage: true,
    sword: true,
  };
  const healed = guardianTurn(s, "tonic");
  assert.equal(healed.hp, 840);
  assert.equal(healed.turn, 1);
  assert.equal(s.hp, 900);
  assert.equal(guardianTurn(s, "sword").enemyHp, 88000);
  assert.throws(() => guardianTurn({ ...s, energy: 0 }, "sword"));
  assert.throws(() => guardianTurn(s, "invalid"));
});
