import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");
function createPrototype(storage = {}) {
  const handlers = {};
  const elements = {
    app: { innerHTML: "" },
    profileButton: { addEventListener() {} },
    name: { value: "Everlasting" },
  };
  const document = {
    getElementById: (id) => elements[id],
    querySelector: () => ({ addEventListener() {} }),
    addEventListener: (event, fn) => {
      handlers[event] = fn;
    },
  };
  const math = Object.create(Math);
  math.random = () => 0;
  vm.runInNewContext(source, {
    document,
    Math: math,
    Date,
    localStorage: {
      getItem: (key) => storage[key] ?? null,
      setItem: (key, value) => {
        storage[key] = value;
      },
    },
  });
  function click(action, value) {
    handlers.click({
      target: { closest: () => ({ dataset: { action, value } }) },
    });
  }
  return { click, elements, storage };
}
function onboard(p) {
  p.click("start");
  p.click("nameNext");
  p.click("village", "Aquamarine");
  p.click("villageNext");
  p.click("guide", "Aiko");
  p.click("fighter", "Ren");
  p.click("finish");
}
test("onboarding persists and reloads the player", () => {
  const p = createPrototype();
  assert.match(p.elements.app.innerHTML, /Enter NinjaSlice/);
  onboard(p);
  assert.match(p.elements.app.innerHTML, /Welcome, Everlasting/);
  const reloaded = createPrototype(p.storage);
  assert.match(reloaded.elements.app.innerHTML, /Welcome, Everlasting/);
});
test("village selection is required", () => {
  const p = createPrototype();
  p.click("start");
  p.click("nameNext");
  p.click("villageNext");
  assert.match(p.elements.app.innerHTML, /Select a village first/);
  assert.equal(Object.keys(p.storage).length, 0);
});
test("reward cannot be claimed twice", () => {
  const p = createPrototype();
  onboard(p);
  p.click("rewards");
  p.click("claim", "daily");
  p.click("claim", "daily");
  assert.equal(JSON.parse(p.storage["ninjaslice.profile.v1"]).xp, 20);
});
test("wild victory grants XP once", () => {
  const p = createPrototype();
  onboard(p);
  p.click("wild");
  for (let i = 0; i < 6; i++) p.click("attack");
  const player = JSON.parse(p.storage["ninjaslice.profile.v1"]);
  assert.equal(player.wins, 1);
  assert.equal(player.xp, 30);
});
test("malformed storage does not prevent loading", () => {
  const p = createPrototype({ "ninjaslice.profile.v1": "{broken" });
  assert.match(p.elements.app.innerHTML, /Enter NinjaSlice/);
});
