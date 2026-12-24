import test from "node:test";
import assert from "node:assert/strict";
import { buildBattleEmbed } from "../bot/battle-embed.mjs";
import { renderProfileCard } from "../bot/battle-art.mjs";
import { newBattle } from "../bot/game.mjs";

test("battle status is inside an embed without image attachments", () => {
  const state = {
    ...newBattle("wild", "Mist Wolf"),
    names: ["Ren", "Mist Wolf"],
  };
  const embed = buildBattleEmbed({ state, status: "active" }).toJSON();
  assert.match(embed.title, /Mist Wolf/);
  assert.match(embed.description, /Battle started/);
  assert.equal(embed.image, undefined);
  assert.equal(embed.fields[0].name, "Ren");
  assert.match(embed.fields[0].value, /HP · 100/);
});
test("profile card remains a PNG", () => {
  const image = renderProfileCard(
    {
      village: "aquamarine",
      xp: "0",
      coins: "0",
      fighter: "Ren",
      guide: "Aiko",
    },
    { wins: 0, losses: 0, winRate: 0 },
    null,
    { name: "Ever" },
  );
  assert.equal(image.toString("ascii", 12, 16), "IHDR");
});
