import test from "node:test";
import assert from "node:assert/strict";
import { buildProfileEmbed } from "../bot/profile-embed.mjs";

const player = {
  village: "aquamarine",
  guide: "Aiko",
  fighter: "Kai",
  xp: "435",
  coins: "1250",
  created_at: "2026-12-01T00:00:00Z",
};
const user = { name: "Ever", avatar: "https://example.com/avatar.png" };
const stats = { wins: 3, losses: 1, winRate: 75 };

test("profile card shows level progress, rank and player data", () => {
  const embed = buildProfileEmbed(
    player,
    stats,
    { rating: 1100, matches: 2 },
    user,
    "<:xp:123>",
  );
  assert.equal(embed.title, "NinjaSlice");
  assert.equal(embed.thumbnail.url, user.avatar);
  assert.match(embed.description, /LEVEL 3/);
  assert.match(embed.description, /135 \/ 300 XP/);
  assert.equal(
    embed.fields.find((field) => field.name === "Rank").value,
    "Provisional",
  );
  assert.equal(
    embed.fields.find((field) => field.name === "Ninja Coins").value,
    "1,250",
  );
});

test("level boundary and unranked players have safe defaults", () => {
  const embed = buildProfileEmbed({ ...player, xp: "600" }, stats, null, user);
  assert.match(embed.description, /LEVEL 4/);
  assert.match(embed.description, /0 \/ 400 XP/);
  assert.equal(
    embed.fields.find((field) => field.name === "Rating").value,
    "1,000 ELO",
  );
});
