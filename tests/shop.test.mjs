import test from "node:test";
import assert from "node:assert/strict";
import { shopItems, purchaseCost, MAX_PURCHASE } from "../bot/shop.mjs";
import { newBattle, resolveItem } from "../bot/game.mjs";
import { items } from "../bot/quests.mjs";
import { commands } from "../bot/commands.mjs";
test("shop prices and purchase bounds are validated", () => {
  for (const item of shopItems) {
    assert.ok(items[item.id]);
    assert.equal(purchaseCost(item.id, 2), item.price * 2);
    for (const quantity of [0, -1, 1.5, MAX_PURCHASE + 1])
      assert.throws(() => purchaseCost(item.id, quantity));
  }
  assert.throws(() => purchaseCost("training_scroll", 1));
});
test("consumables restore bounded stats and cost a wild turn", () => {
  const state = newBattle("wild");
  assert.throws(() => resolveItem(state, "field_tonic", () => 0));
  assert.throws(() => resolveItem(state, "focus_draught", () => 0));
  const hurt = { ...state, hp: [70, 60], energy: [20, 30] };
  const healed = resolveItem(hurt, "field_tonic", () => 0);
  assert.equal(healed.hp[0], 82);
  assert.equal(healed.version, 1);
  assert.equal(hurt.hp[0], 70);
  assert.equal(resolveItem(hurt, "focus_draught", () => 0).energy[0], 30);
  assert.throws(() =>
    resolveItem({ ...hurt, kind: "duel" }, "field_tonic", () => 0),
  );
});
test("shop commands are registered", () => {
  for (const name of ["shop", "buy", "use"])
    assert.ok(commands.some((c) => c.name === name));
});
