import { REST, Routes } from "discord.js";
import { commands } from "./commands.mjs";
const { DISCORD_BOT_TOKEN, DISCORD_APPLICATION_ID, DISCORD_GUILD_ID } =
  process.env;
if (!DISCORD_BOT_TOKEN || !DISCORD_APPLICATION_ID)
  throw new Error("Bot token and application ID are required.");
if (!DISCORD_GUILD_ID && !process.argv.includes("--global"))
  throw new Error(
    "Set DISCORD_GUILD_ID for test registration, or pass --global explicitly.",
  );
const rest = new REST({ version: "10" }).setToken(DISCORD_BOT_TOKEN);
const route = DISCORD_GUILD_ID
  ? Routes.applicationGuildCommands(DISCORD_APPLICATION_ID, DISCORD_GUILD_ID)
  : Routes.applicationCommands(DISCORD_APPLICATION_ID);
await rest.put(route, { body: commands });
console.log("Registered " + commands.length + " commands.");
