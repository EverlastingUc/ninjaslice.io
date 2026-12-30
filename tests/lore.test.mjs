import test from "node:test";
import assert from "node:assert/strict";
import { elements, regions } from "../bot/world-data.mjs";
import {
  masterTopics,
  essenceEntries,
  masterDialogue,
  essenceEntry,
} from "../bot/lore.mjs";
import { commands } from "../bot/commands.mjs";

test("each elemental Master has dialogue for every topic", () => {
  for (const element of elements) {
    for (const topic of Object.keys(masterTopics)) {
      const embed = masterDialogue(element, topic).embeds[0];
      assert.ok(embed.description.length);
      assert.equal(embed.fields[0].value, regions[element].guardian);
    }
  }
  assert.equal(masterDialogue("dragon"), null);
  assert.equal(masterDialogue("water", "unknown"), null);
});

test("essence records and world commands are available", () => {
  for (const key of Object.keys(essenceEntries)) {
    assert.ok(essenceEntry(key).embeds[0].description);
  }
  assert.equal(essenceEntry("unknown"), null);
  const world = commands.find((c) => c.name === "world");
  for (const name of ["master", "essence"]) {
    assert.ok(world.options.some((o) => o.name === name));
  }
});
