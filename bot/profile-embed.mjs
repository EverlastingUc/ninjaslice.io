import { levelInfo } from "./progression.mjs";
import { escapeMarkdown } from "discord.js";
import { profileColors } from "./profile-style.mjs";
import { villages } from "./game.mjs";
import { INITIAL_RATING, PLACEMENT_MATCHES, rankName } from "./rank-rules.mjs";

const colors = {
  Water: 0x269bea,
  Fire: 0xf27732,
  Electric: 0x9a67ef,
  Grass: 0x40b878,
};

const number = new Intl.NumberFormat("en-US");

export function buildProfileEmbed(player, stats, ranking, user) {
  const village = villages.find((entry) => entry.id === player.village);
  const element = village?.element ?? "Unknown";
  const { level, progress, required } = levelInfo(player.xp);
  const filled = Number((progress * 10n) / required);
  const rating = ranking?.rating ?? INITIAL_RATING;
  const matches = ranking?.matches ?? 0;
  const rank = rankName(rating, matches);
  const joined = Math.floor(new Date(player.created_at).getTime() / 1000);
  return {
    color: profileColors[player.profile_color] ?? colors[element] ?? 0x368de5,
    author: { name: "NINJASLICE · " + (player.profile_title ?? "PLAYER CARD") },
    title: user.name,
    thumbnail: { url: user.avatar },
    description:
      "**LEVEL " +
      number.format(level) +
      "**\n" +
      "▰".repeat(filled) +
      "▱".repeat(10 - filled) +
      "\n" +
      "**" +
      progress +
      " / " +
      number.format(required) +
      " XP** to next level" +
      (player.profile_motto
        ? "\n\n" + escapeMarkdown(player.profile_motto)
        : ""),
    fields: [
      { name: "Village", value: village?.name ?? player.village, inline: true },
      { name: "Element", value: element, inline: true },
      { name: "Rank", value: rank, inline: true },
      { name: "Wins", value: number.format(stats.wins), inline: true },
      { name: "Losses", value: number.format(stats.losses), inline: true },
      { name: "Win rate", value: stats.winRate + "%", inline: true },
      { name: "Rating", value: number.format(rating) + " ELO", inline: true },
      {
        name: "Ranked matches",
        value:
          matches < PLACEMENT_MATCHES
            ? matches + " / " + PLACEMENT_MATCHES + " placements"
            : number.format(matches),
        inline: true,
      },
      {
        name: "Ninja Coins",
        value: number.format(BigInt(player.coins)),
        inline: true,
      },
      {
        name: "Companions",
        value: "Guide · " + player.guide + "\nFighter · " + player.fighter,
      },
      ...(Number.isFinite(joined)
        ? [{ name: "Joined", value: "<t:" + joined + ":D>" }]
        : []),
    ],
    footer: { text: "NinjaSlice · Shinobi record" },
  };
}
