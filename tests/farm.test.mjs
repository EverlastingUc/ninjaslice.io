import test from "node:test";
import assert from "node:assert/strict";
import { crops, validSlot, createFarmStore } from "../bot/farm.mjs";
import { commands } from "../bot/commands.mjs";

test("farm crops and plot limits are bounded", async () => {
  assert.equal(crops.healing_herb.item, "field_tonic");
  assert.equal(crops.focus_root.hours, 8);
  assert.ok(validSlot(1) && validSlot(2));
  for (const slot of [0, 3, 1.5, "1", null])
    assert.equal(validSlot(slot), false);
  const farm = createFarmStore(null);
  await assert.rejects(() => farm.plant("1", 1, "__proto__"), /Invalid/);
  await assert.rejects(() => farm.harvest("1", 3), /Invalid/);
});

test("farm and private account actions are registered", () => {
  assert.deepEqual(
    commands.find((c) => c.name === "farm").options.map((o) => o.name),
    ["status", "plant", "harvest"],
  );
  assert.ok(
    commands
      .find((c) => c.name === "privacy")
      .options.some((o) => o.name === "reset"),
  );
});
