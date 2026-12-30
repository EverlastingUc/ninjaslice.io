import {
  LabelBuilder,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { villages } from "./game.mjs";

// Initial starter choices use existing creature designs.
export const starters = Object.freeze([
  { id: "tidefin_drake", name: "Tidefin Drake", element: "Water" },
  { id: "ashwing_raptor", name: "Ashwing Raptor", element: "Fire" },
  { id: "mossfang_lynx", name: "Mossfang Lynx", element: "Grass" },
  { id: "volt_hare", name: "Volt Hare", element: "Electric" },
]);

export function validJourney(name, village, starter) {
  return (
    typeof name === "string" &&
    /^[\p{L}\p{N}_. -]{2,32}$/u.test(name) &&
    name === name.trim() &&
    villages.some((v) => v.id === village) &&
    starters.some((s) => s.id === starter)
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
  const starter = new StringSelectMenuBuilder()
    .setCustomId("starter")
    .setRequired(true)
    .setPlaceholder("Choose one starter")
    .addOptions(
      starters.map((s) => ({
        label: s.name,
        value: s.id,
        description: s.element,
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
      new LabelBuilder()
        .setLabel("Starter")
        .setStringSelectMenuComponent(starter),
    );
}

export function welcomeMessage(name, village, starter) {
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
    components: [],
    allowedMentions: { parse: [] },
  };
}
