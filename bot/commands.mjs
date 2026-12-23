import { SlashCommandBuilder, PermissionFlagsBits } from "discord.js";
import { rewardTypes } from "./game.mjs";
export const commands = [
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
