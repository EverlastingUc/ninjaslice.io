import test from "node:test";
import assert from "node:assert/strict";
import {
  applicationEmojis,
  symbolEmojis,
  fangEmojis,
  shardEmoji,
  itemEmojis,
  namedEmojis,
  itemEmojiName,
  emojiPreviewGroups,
  emojiId,
  emojiOption,
  emojiPreview,
  emojiText,
  withEmoji,
} from "../bot/discord-emoji.mjs";
import { buildBattleEmbed } from "../bot/battle-embed.mjs";

test("application emoji IDs are unique and formatted for Discord", () => {
  const ids = Object.values(applicationEmojis);
  assert.equal(ids.length, 11);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^\d{17,20}$/.test(id)));
  assert.equal(emojiText("Water"), "<:water_symbol:1586044667844239361>");
  assert.deepEqual(emojiOption("STEEL"), { id: applicationEmojis.steel });
});

test("unknown and invalid names safely fall back to text", () => {
  for (const name of [null, undefined, "", "unknown", "__proto__"]) {
    assert.equal(emojiId(name), null);
    assert.equal(emojiText(name), "");
    assert.equal(emojiOption(name), undefined);
    assert.equal(withEmoji(name, "Label"), "Label");
  }
});

test("help preview contains every uploaded emoji", () => {
  assert.ok(emojiPreviewGroups().every((group) => group.length <= 1024));
  for (const name of Object.keys(symbolEmojis)) {
    assert.ok(emojiPreview().includes(emojiText(name + "_symbol")));
  }
  for (const name of Object.keys(fangEmojis)) {
    assert.ok(emojiPreview().includes(emojiText(name + "_fang")));
  }
  assert.ok(emojiPreview().includes("<:shard:" + shardEmoji + ">"));
  assert.equal(emojiText("dragon"), "<:dragon_symbol:1586044621262430348>");
  assert.equal(Object.keys(namedEmojis).length, 47);
  assert.equal(new Set(Object.values(namedEmojis)).size, 47);
  for (const name of Object.keys(itemEmojis)) {
    assert.ok(emojiPreview().includes(emojiText(name)));
  }
  assert.equal(itemEmojiName("water_guardian_relic"), "leviathan_scale");
  assert.equal(itemEmojiName("fairy_relic"), "fairy_wing_crystal");
  assert.equal(itemEmojiName("unknown"), null);
});

test("battle embeds show the participant element when available", () => {
  const embed = buildBattleEmbed({
    status: "active",
    state: {
      kind: "duel",
      names: ["A", "B"],
      elements: ["water", "steel"],
      hp: [100, 90],
      energy: [30, 20],
      turn: 0,
      version: 0,
    },
  }).toJSON();
  assert.equal(embed.fields[0].name, withEmoji("water", "A"));
  assert.equal(embed.fields[1].name, withEmoji("steel", "B"));
});
