import { starterForVillage, starterLines } from "./starters.mjs";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  LabelBuilder,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { villages } from "./game.mjs";

export const starters = Object.freeze(
  Object.values(starterLines).map((line) => ({
    id: line.id,
    name: line.stages[0],
    element: line.element,
  })),
);
export function validJourney(
  name,
  village,
  starter = starterForVillage(village)?.id,
) {
  return (
    typeof name === "string" &&
    /^[\p{L}\p{N}_. -]{2,32}$/u.test(name) &&
    name === name.trim() &&
    Boolean(starterForVillage(village)) &&
    starterForVillage(village).id === starter
  );
}

export function journeyModal(id, username) {
  const name = new TextInputBuilder()
    .setCustomId("name")
    .setStyle(TextInputStyle.Short)
    .setMinLength(2)
    .setMaxLength(32)
    .setRequired(true);
  if (username && /^[\p{L}\p{N}_. -]{2,32}$/u.test(username))
    name.setValue(username);
  const village = new StringSelectMenuBuilder()
    .setCustomId("village")
    .setRequired(true)
    .setPlaceholder("Choose your starting village")
    .addOptions(
      villages.map((v) => ({
        label: v.name,
        value: v.id,
        description: v.element,
      })),
    );
  return new ModalBuilder()
    .setCustomId("ns:s:" + id + ":journey")
    .setTitle("Begin your NinjaSlice journey")
    .addLabelComponents(
      new LabelBuilder().setLabel("Name").setTextInputComponent(name),
      new LabelBuilder()
        .setLabel("Village")
        .setStringSelectMenuComponent(village),
    );
}

export function welcomeMessage(
  name,
  village,
  starter = starterForVillage(village)?.id,
  userId = null,
) {
  const v = villages.find((x) => x.id === village);
  const s = starters.find((x) => x.id === starter);
  return {
    embeds: [
      {
        color: 0x64748b,
        title: "NinjaSlice · Professor Jave",
        description:
          "Ah, " +
          name +
          "! Welcome to NinjaSlice. I’m Professor Jave. I study the elements and the traditions of our villages. You’ve chosen " +
          v.name +
          ", so that’s where your journey will begin. My wife, Professor Marie, has something to tell you about your starter.",
      },
      {
        color: 0x64748b,
        title: "Professor Marie",
        description:
          "Hello, " +
          name +
          "! I’m Professor Marie. I study the creatures that live across our world. " +
          s.name +
          " will be your first companion. Take your time getting to know your village. When you’re ready to encounter a wild creature, use /wild.",
        fields: [
          { name: "Village", value: v.name, inline: true },
          { name: "Starter", value: s.name, inline: true },
        ],
      },
    ],
    components: userId ? [introButton(userId, 1)] : [],
    allowedMentions: { parse: [] },
  };
}

function introButton(userId, step) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("ns:intro:" + userId + ":" + step)
      .setLabel("Continue")
      .setStyle(ButtonStyle.Primary),
  );
}
export function introMessage(player, step) {
  const v = villages.find((x) => x.id === player.village);
  const s = starterForVillage(player.village);
  if (!v || !s || ![1, 2, 3].includes(step)) return null;
  const scenes = [
    {
      title: "Professor Jave",
      description:
        "Explore " +
        v.name +
        " with /world map and /world travel. At the dojo, /world master lets you speak with a Master.",
    },
    {
      title: "Professor Marie",
      description:
        "Your " +
        s.stages[0] +
        " grows as you gain XP. Check /starter status to see its evolution stages. In battle, watch the enemy's intent and use guard when needed.",
    },
    {
      title: "Professor Jave & Professor Marie",
      description:
        "" +
        (player.display_name ?? player.fighter) +
        ", your journey is ready. Use /wild for an encounter and /help to explore the commands.",
    },
  ];
  return {
    embeds: [
      {
        color: 0x64748b,
        ...scenes[step - 1],
        footer: { text: "Introduction · " + step + "/3" },
      },
    ],
    components: step < 3 ? [introButton(player.discord_id, step + 1)] : [],
    allowedMentions: { parse: [] },
  };
}
