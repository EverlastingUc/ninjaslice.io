import test from "node:test";
import assert from "node:assert/strict";
import {
  startEnemyAI,
  advanceEnemyAI,
  chooseEnemyIntent,
} from "../bot/enemy-ai.mjs";
import { newBattle, resolveTurn } from "../bot/game.mjs";
import { enableMoves } from "../bot/moves.mjs";
import { commands } from "../bot/commands.mjs";
test("telegraphed AI charges, guards and retains legacy battles", () => {
  const state = startEnemyAI({
    ...newBattle("wild"),
    enemyPattern: "aggressive",
  });
  state.enemyAI.intent = "charge";
  assert.equal(advanceEnemyAI(state, 10).damage, 0);
  assert.equal(state.enemyAI.intent, "strike");
  assert.equal(advanceEnemyAI(state, 10).damage, 15);
  assert.equal(state.enemyAI.charged, false);
  assert.equal(
    chooseEnemyIntent({
      hp: [100, 20],
      guards: [false, false],
      enemyPattern: "defensive",
      version: 2,
    }),
    "guard",
  );
  const battle = enableMoves(
    startEnemyAI({
      ...newBattle("wild"),
      elements: ["water", "fire"],
      levels: [1, 1],
    }),
  );
  battle.enemyAI.intent = "guard";
  const after = resolveTurn(
    battle,
    "attack",
    () => 0,
    () => 99,
  );
  assert.equal(after.guards[1], true);
  assert.equal(after.hp[0], 100);
});
test("solo Dragon and recovery commands are registered without shared raids", () => {
  assert.ok(!commands.some((c) => c.name === "raid"));
  assert.ok(
    commands.some(
      (c) =>
        c.name === "world" && c.options.some((o) => o.name === "challenge"),
    ),
  );
  assert.ok(commands.some((c) => c.name === "battle-resume"));
  for (const name of ["dragon-spawn", "dragon-stop", "dragon-status"])
    assert.ok(commands.some((c) => c.name === name));
});
