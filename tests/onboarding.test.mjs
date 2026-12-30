import test from "node:test";
import assert from "node:assert/strict";
import {
  journeyModal,
  starters,
  validJourney,
  welcomeMessage,
} from "../bot/onboarding.mjs";
import { villages } from "../bot/game.mjs";

test("journey modal includes name, village and four distinct starters", () => {
  const modal = journeyModal("123", "Everlasting").toJSON();
  assert.equal(modal.custom_id, "ns:s:123:journey");
  assert.equal(modal.components[0].component.value, "Everlasting");
  assert.equal(modal.components[1].component.options.length, villages.length);
  assert.equal(modal.components[2].component.options.length, 4);
  assert.equal(new Set(starters.map((s) => s.id)).size, 4);
});

test("journey validates names and selections", () => {
  assert.equal(
    validJourney("Everlasting", "aquamarine", "tidefin_drake"),
    true,
  );
  assert.equal(validJourney("x", "aquamarine", "tidefin_drake"), false);
  assert.equal(validJourney("Ever", "missing", "tidefin_drake"), false);
  assert.equal(validJourney("Ever", "aquamarine", "missing"), false);
  assert.equal(
    validJourney("Ever @everyone", "aquamarine", "tidefin_drake"),
    false,
  );
});

test("welcome includes guide, village and selected starter", () => {
  const message = welcomeMessage("Ever", "aquamarine", "tidefin_drake");
  assert.match(message.embeds[0].title, /Professor Jave/);
  assert.match(
    message.embeds[0].description,
    /Ever.*Professor Jave.*Aquamarine.*Professor Marie/,
  );
  assert.match(message.embeds[1].title, /Professor Marie/);
  assert.match(
    message.embeds[1].description,
    /Ever.*Professor Marie.*Tidefin Drake.*\/wild/,
  );
  assert.deepEqual(message.allowedMentions.parse, []);
});
