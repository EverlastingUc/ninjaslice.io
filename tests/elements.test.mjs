import test from "node:test";
import assert from "node:assert/strict";
import {
  eligibleTrial,
  elementId,
  newTrial,
  starterElement,
  trialTurn,
  trials,
  skillName,
} from "../bot/elements.mjs";
import { newBattle, resolveTurn } from "../bot/game.mjs";

test("elements use stable IDs and preserve the starting village", () => {
  assert.equal(trials.length, 8);
  assert.equal(new Set(trials.map((t) => t.id)).size, 8);
  assert.equal(starterElement("aquamarine"), "water");
  assert.equal(elementId("Water"), false);
  assert.throws(() => starterElement("unknown"));
  const player = { village: "aquamarine", xp: "300" };
  assert.throws(() => eligibleTrial(player, "water", []), /already unlocked/);
  assert.throws(
    () => eligibleTrial(player, "fire", ["fire"]),
    /already unlocked/,
  );
  assert.throws(
    () => eligibleTrial({ ...player, xp: 299 }, "fire", []),
    /level 3/,
  );
  assert.doesNotThrow(() => eligibleTrial(player, "fire", []));
});

test("each trial has a reachable objective", () => {
  const routes = {
    water: ["guard", "guard", "guard"],
    fire: ["skill", "skill", "skill"],
    electric: ["skill", "skill", "skill"],
    grass: ["attack", "recover", "skill", "skill"],
    ice: ["skill", "skill", "skill"],
    rock: ["skill", "skill", "skill"],
    flying: ["skill", "skill", "skill"],
    steel: ["skill", "skill", "skill"],
  };
  for (const [element, actions] of Object.entries(routes)) {
    const state = actions.reduce(trialTurn, newTrial(element));
    assert.equal(state.status, "won", element);
    assert.throws(() => trialTurn(state, "attack"), /Invalid trial action/);
  }
});

test("trial failures and action validation are bounded", () => {
  assert.throws(() => newTrial("unknown"), /Unknown element/);
  const initial = newTrial("grass");
  assert.throws(() => trialTurn(initial, "recover"), /HP is already full/);
  assert.throws(() => trialTurn(initial, "invalid"), /Invalid trial action/);
  assert.equal(initial.turns, 0);
  let s = newTrial("electric");
  for (let i = 0; i < 4; i++) s = trialTurn(s, "guard");
  assert.equal(s.status, "failed");
  let grass = newTrial("grass");
  for (let i = 0; i < 3; i++) grass = trialTurn(grass, "skill");
  assert.equal(grass.status, "failed");
  assert.equal(grass.recovered, false);
});

test("equipped skill names appear in battle logs", () => {
  const state = {
    ...newBattle("duel"),
    skills: [skillName("fire"), skillName("water")],
  };
  assert.match(resolveTurn(state, "skill", () => 0).log, /Ember Crown dealt/);
  assert.match(
    resolveTurn(newBattle("duel"), "skill", () => 0).log,
    /Skill dealt/,
  );
});
