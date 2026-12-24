import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { RAID_ACTIONS, RAID_HP } from "./raid-rules.mjs";
export function raidMessage(raid) {
  if (!raid)
    return { content: "No raid found in this server.", components: [] };
  const live =
    raid.status === "active" &&
    raid.live !== false &&
    new Date(raid.expires_at) > new Date();
  const status = live
    ? "active"
    : raid.status === "active"
      ? "expired"
      : raid.status;
  const components = live
    ? [
        new ActionRowBuilder().addComponents(
          ...RAID_ACTIONS.map((action) =>
            new ButtonBuilder()
              .setCustomId("ns:r:" + raid.id + ":" + action)
              .setLabel(action[0].toUpperCase() + action.slice(1))
              .setStyle(
                action === "heavy"
                  ? ButtonStyle.Primary
                  : ButtonStyle.Secondary,
              ),
          ),
        ),
      ]
    : [];
  return {
    embeds: [
      {
        title: "Mythical Dragon Raid",
        description:
          "Status: " +
          status +
          "\nPhase: " +
          raid.phase +
          "/3\nHP: " +
          raid.hp +
          "/" +
          RAID_HP +
          (raid.members !== undefined
            ? "\nMembers: " + raid.members + "/50"
            : ""),
        footer: { text: "Raid ID: " + raid.id },
      },
    ],
    components,
    allowedMentions: { parse: [] },
  };
}
