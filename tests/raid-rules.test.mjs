import test from "node:test";
import assert from "node:assert/strict";
import { raidPhase, raidReward, raidTurn } from "../bot/raid-rules.mjs";
import {
  startEnemyAI,
  advanceEnemyAI,
  chooseEnemyIntent,
} from "../bot/enemy-ai.mjs";
import { newBattle, resolveTurn } from "../bot/game.mjs";
import { enableMoves } from "../bot/moves.mjs";
import { commands } from "../bot/commands.mjs";
const raid = { hp: 100000, revision: 0 };
const member = { hp: 100, energy: 30, damage: 0, actions: 0, heavy_ready: 0 };

test("raid phases, capped damage, cooldown and rewards", () => {
  assert.deepEqual([100000, 70000, 30000, 0].map(raidPhase), [1, 2, 3, 3]);
  const heavy = raidTurn(raid, member, "heavy");
  assert.equal(heavy.raid.hp, 96500);
  assert.equal(heavy.member.energy, 20);
  assert.throws(() => raidTurn(heavy.raid, heavy.member, "heavy"), /cooldown/);
  const final = raidTurn({ hp: 10, revision: 20 }, member, "strike");
  assert.equal(final.damage, 10);
  assert.equal(final.received, 0);
  assert.deepEqual(raidReward(0), { xp: 0, coins: 0 });
  assert.deepEqual(raidReward(100000), { xp: 130, coins: 60 });
  assert.throws(() => raidReward(-1));
});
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
test("raid and recovery commands are registered", () => {
  assert.ok(commands.some((c) => c.name === "raid"));
  assert.ok(commands.some((c) => c.name === "battle-resume"));
});
