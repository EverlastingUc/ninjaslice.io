import { SlashCommandBuilder, PermissionFlagsBits } from "discord.js";
import { rewardTypes } from "./game.mjs";
import { trials } from "./elements.mjs";
import { quests } from "./quests.mjs";
import { shopItems, MAX_PURCHASE } from "./shop.mjs";
export const commands = [
  new SlashCommandBuilder()
    .setName("moves")
    .setDescription("View your equipped elemental moves and cooldowns"),
  new SlashCommandBuilder()
    .setName("element")
    .setDescription("Manage permanent elements and trials")
    .addSubcommand((s) =>
      s.setName("status").setDescription("View elements and active trial"),
    )
    .addSubcommand((s) =>
      s
        .setName("trial")
        .setDescription("Start an additional element trial")
        .addStringOption((o) =>
          o
            .setName("element")
            .setDescription("Element to unlock")
            .setRequired(true)
            .addChoices(...trials.map((t) => ({ name: t.id, value: t.id }))),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("equip")
        .setDescription("Equip an unlocked element")
        .addStringOption((o) =>
          o
            .setName("element")
            .setDescription("Element to equip")
            .setRequired(true)
            .addChoices(...trials.map((t) => ({ name: t.id, value: t.id }))),
        ),
    )
    .addSubcommand((s) =>
      s.setName("abandon").setDescription("Abandon your active trial"),
    ),
  new SlashCommandBuilder()
    .setName("ranked")
    .setDescription("Manage global ranked matchmaking")
    .addSubcommand((s) =>
      s.setName("join").setDescription("Join the ranked queue"),
    )
    .addSubcommand((s) =>
      s.setName("status").setDescription("View rating, queue or active match"),
    )
    .addSubcommand((s) =>
      s.setName("cancel").setDescription("Leave the ranked queue"),
    ),
  new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the global ranked leaderboard"),
  new SlashCommandBuilder()
    .setName("shop")
    .setDescription("View items for sale"),
  new SlashCommandBuilder()
    .setName("buy")
    .setDescription("Buy a shop item")
    .addStringOption((o) =>
      o
        .setName("item")
        .setDescription("Item to buy")
        .setRequired(true)
        .addChoices(
          ...shopItems.map((i) => ({
            name: i.id.replaceAll("_", " "),
            value: i.id,
          })),
        ),
    )
    .addIntegerOption((o) =>
      o
        .setName("quantity")
        .setDescription("Number to buy")
        .setMinValue(1)
        .setMaxValue(MAX_PURCHASE),
    ),
  new SlashCommandBuilder()
    .setName("use")
    .setDescription("Use a consumable in your wild battle")
    .addStringOption((o) =>
      o
        .setName("item")
        .setDescription("Item to use")
        .setRequired(true)
        .addChoices(
          ...shopItems.map((i) => ({
            name: i.id.replaceAll("_", " "),
            value: i.id,
          })),
        ),
    ),
  new SlashCommandBuilder()
    .setName("quests")
    .setDescription("View quest progress"),
  new SlashCommandBuilder()
    .setName("inventory")
    .setDescription("View earned items"),
  new SlashCommandBuilder()
    .setName("quest")
    .setDescription("Manage quests")
    .addSubcommand((s) =>
      s
        .setName("claim")
        .setDescription("Claim a completed quest")
        .addStringOption((o) =>
          o
            .setName("id")
            .setDescription("Quest to claim")
            .setRequired(true)
            .addChoices(...quests.map((q) => ({ name: q.name, value: q.id }))),
        ),
    ),
  new SlashCommandBuilder()
    .setName("chatxp")
    .setDescription("Manage opt-in chat XP for this server")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addStringOption((o) =>
      o
        .setName("action")
        .setDescription("Chat XP setting")
        .setRequired(true)
        .addChoices(
          { name: "Enable", value: "enable" },
          { name: "Disable", value: "disable" },
          { name: "Status", value: "status" },
        ),
    ),
  new SlashCommandBuilder()
    .setName("start")
    .setDescription("Create your NinjaSlice profile"),
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show NinjaSlice commands"),
  new SlashCommandBuilder()
    .setName("profile")
    .setDescription("View your profile"),
  new SlashCommandBuilder()
    .setName("village")
    .setDescription("View starting villages"),
  new SlashCommandBuilder()
    .setName("rewards")
    .setDescription("View reward commands and reset rules"),
  ...rewardTypes.map((t) =>
    new SlashCommandBuilder()
      .setName(t)
      .setDescription("Claim your " + t + " reward"),
  ),
  new SlashCommandBuilder()
    .setName("wild")
    .setDescription("Start a wild battle"),
  new SlashCommandBuilder()
    .setName("battle")
    .setDescription("Challenge another player to a duel")
    .addUserOption((o) =>
      o.setName("user").setDescription("Player to challenge").setRequired(true),
    ),
].map((c) => c.toJSON());
