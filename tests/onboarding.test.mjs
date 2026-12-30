import test from "node:test";
import assert from "node:assert/strict";
import {
  journeyModal,
  starters,
  validJourney,
  welcomeMessage,
} from "../bot/onboarding.mjs";
import { villages } from "../bot/game.mjs";

test("journey modal includes name and village; starter is automatic", () => {
  const modal = journeyModal("123", "Everlasting").toJSON();
  assert.equal(modal.custom_id, "ns:s:123:journey");
  assert.equal(modal.components[0].component.value, "Everlasting");
  assert.equal(modal.components[1].component.options.length, villages.length);
  assert.equal(modal.components.length, 2);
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
  assert.equal(validJourney("Ever", "aquamarine", "volt_hare"), false);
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
    /Ever.*Professor Marie.*Tidali.*\/wild/,
  );
  assert.deepEqual(message.allowedMentions.parse, []);
});

test("intro scenes have an owner-bound continuation and finish", async () => {
  const { introMessage } = await import("../bot/onboarding.mjs");
  const player = {
    discord_id: "123",
    display_name: "Krishna",
    village: "aquamarine",
  };
  const welcome = welcomeMessage(
    "Krishna",
    player.village,
    "tidefin_drake",
    player.discord_id,
  );
  assert.equal(
    welcome.components[0].toJSON().components[0].custom_id,
    "ns:intro:123:1",
  );
  assert.equal(introMessage(player, 1).components.length, 1);
  assert.equal(introMessage(player, 3).components.length, 0);
  assert.equal(introMessage(player, 4), null);
});
