import test from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { renderBattle } from "../bot/battle-art.mjs";
import { newBattle, resolveTurn } from "../bot/game.mjs";

function fixture() {
  return {
    status: "active",
    state: {
      ...newBattle("wild", "Mist Wolf"),
      elements: ["water"],
      encounterVillage: "aquamarine",
      names: ["Ren", "Mist Wolf"],
      levels: [3, 1],
    },
  };
}
test("battle render is a complete, decodable RGB PNG", () => {
  const image = renderBattle(fixture());
  assert.deepEqual(
    [...image.subarray(0, 8)],
    [137, 80, 78, 71, 13, 10, 26, 10],
  );
  assert.equal(image.readUInt32BE(16), 900);
  assert.equal(image.readUInt32BE(20), 621);
  let offset = 8;
  const data = [];
  while (offset < image.length) {
    const size = image.readUInt32BE(offset);
    const type = image.toString("ascii", offset + 4, offset + 8);
    if (type === "IDAT")
      data.push(image.subarray(offset + 8, offset + 8 + size));
    offset += size + 12;
  }
  assert.equal(inflateSync(Buffer.concat(data)).length, (900 * 3 + 1) * 621);
});
test("scene changes with village, action and HP without mutating state", () => {
  const battle = fixture();
  const before = structuredClone(battle);
  const original = renderBattle(battle);
  assert.deepEqual(battle, before);
  assert.deepEqual(renderBattle(battle), original);
  battle.state.encounterVillage = "flamecrest";
  assert.notDeepEqual(renderBattle(battle), original);
  battle.state = resolveTurn(
    battle.state,
    "attack",
    () => 0,
    () => 99,
  );
  assert.equal(battle.state.visualAction, "attack");
  assert.notDeepEqual(renderBattle(battle), original);
});
test("legacy and completed battles render without portrait metadata", () => {
  const battle = { status: "complete", state: newBattle("duel") };
  assert.equal(renderBattle(battle).toString("ascii", 12, 16), "IHDR");
});
