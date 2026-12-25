import { fileURLToPath } from "node:url";
import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { allRegions, legendary, placesFor } from "./world-data.mjs";
import { withEmoji } from "./discord-emoji.mjs";

export function fangFile(element) {
  if (!Object.hasOwn(allRegions, element)) throw new Error("Unknown element.");
  return new AttachmentBuilder(
    fileURLToPath(
      new URL("./assets/fangs/" + element + ".webp", import.meta.url),
    ),
    { name: "fang.webp" },
  );
}
export function fangMessage(element) {
  const title = element[0].toUpperCase() + element.slice(1) + " Fang";
  return {
    embeds: [
      {
        title: withEmoji(element + "_fang", title),
        image: { url: "attachment://fang.webp" },
      },
    ],
    files: [fangFile(element)],
    allowedMentions: { parse: [] },
  };
}
export function worldMap(data, region) {
  if (!region)
    return {
      embeds: [
        {
          title: "NinjaSlice World",
          description: Object.entries(allRegions)
            .map(
              ([id, r]) =>
                withEmoji(id, r.name) +
                " · " +
                (Object.hasOwn(legendary, id)
                  ? "Legendary location"
                  : "Village"),
            )
            .join("\n"),
          footer: {
            text:
              "Current: " +
              (data.place?.name ?? "Unknown") +
              " · Use /world map region to inspect.",
          },
        },
      ],
    };
  const r = allRegions[region];
  if (!r) throw new Error("Unknown element.");
  return {
    embeds: [
      {
        title: withEmoji(region, r.name),
        description: placesFor(region)
          .map((p) => "**" + p.name + "** · " + p.kind + "\n`" + p.id + "`")
          .join("\n"),
        footer: { text: "Use /world travel with a location ID." },
      },
    ],
  };
}
export function guardianMessage(id, battle) {
  const s = battle.state;
  const finished = battle.finished || s.hp <= 0 || s.enemyHp <= 0;
  const buttons = ["strike", "sword", "guard", "tonic", "draught"];
  const rows = finished
    ? []
    : [buttons.slice(0, 3), buttons.slice(3)].map((group) =>
        new ActionRowBuilder().addComponents(
          ...group.map((action) =>
            new ButtonBuilder()
              .setCustomId("ns:w:" + id + ":" + s.turn + ":" + action)
              .setLabel(
                {
                  tonic: "Field Tonic",
                  draught: "Focus Draught",
                  sword: "Sword",
                  strike: "Strike",
                  guard: "Guard",
                }[action],
              )
              .setStyle(
                action === "sword"
                  ? ButtonStyle.Primary
                  : ButtonStyle.Secondary,
              )
              .setDisabled(action === "sword" && (!s.sword || s.energy < 15)),
          ),
        ),
      );
  return {
    embeds: [
      {
        title: withEmoji(battle.element, allRegions[battle.element].guardian),
        description:
          s.log +
          (finished
            ? s.enemyHp === 0
              ? "\nVictory. Reward obtained."
              : "\nDefeat."
            : ""),
        fields: [
          {
            name: "Your HP",
            value: s.hp + " / " + (s.playerMaxHp ?? 1000),
            inline: true,
          },
          {
            name: "Guardian HP",
            value: s.enemyHp + " / " + s.maxHp,
            inline: true,
          },
          { name: "Energy", value: String(s.energy), inline: true },
        ],
        footer: {
          text: [
            s.rarity,
            s.guardianLevel &&
              "Level " + s.guardianLevel.toLocaleString("en-US"),
            "Turn " + s.turn,
          ]
            .filter(Boolean)
            .join(" · "),
        },
      },
    ],
    components: rows,
    allowedMentions: { parse: [] },
  };
}
