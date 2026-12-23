import test from "node:test";
import assert from "node:assert/strict";
import { newPractice, practiceTurn } from "../bot/practice.mjs";
import { applyCompanion, companionNames } from "../bot/companions.mjs";
import { createPrivacyStore } from "../bot/privacy.mjs";

test("practice persists turn state and finishes without mutating input", () => {
  const initial = newPractice();
  let s = initial;
  for (const action of ["skill", "skill", "skill", "attack"])
    s = practiceTurn(s, action);
  assert.equal(s.status, "won");
  assert.equal(s.turn, 4);
  assert.equal(initial.turn, 0);
  assert.throws(() => practiceTurn(s, "attack"));
  assert.throws(() => practiceTurn({ ...initial, energy: 0 }, "skill"));
});
test("practice cannot continue forever", () => {
  let s = newPractice();
  while (s.status === "active") s = practiceTurn(s, "guard");
  assert.equal(s.status, "failed");
  assert.equal(s.turn, 12);
});
test("companion bonuses apply only to wild battles", () => {
  assert.equal(companionNames.length, 6);
  const wild = { kind: "wild", energy: [30, 30] };
  applyCompanion(wild, "Kai");
  assert.equal(wild.energy[0], 35);
  const duel = { kind: "duel", energy: [30, 30] };
  applyCompanion(duel, "Kai");
  assert.equal(duel.energy[0], 30);
});
test("account deletion requires explicit confirmation before database access", async () => {
  const privacy = createPrivacyStore(null);
  await assert.rejects(
    privacy.deleteAccount("123", false),
    /Confirm account deletion/,
  );
});
