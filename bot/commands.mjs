import { soundCues } from "./sound-cues.mjs";
import { masterTopics, essenceEntries } from "./lore.mjs";
import { allRegions, legendary, recipes } from "./world-data.mjs";
import { profileBackgrounds } from "./profile-backgrounds.mjs";
import { profileTitles, profileColors } from "./profile-style.mjs";
import { SlashCommandBuilder, PermissionFlagsBits } from "discord.js";
import { rewardTypes } from "./game.mjs";
import { trials } from "./elements.mjs";
import { quests } from "./quests.mjs";
import { shopItems, MAX_PURCHASE } from "./shop.mjs";
export const commands = [
  new SlashCommandBuilder()
    .setName("starter")
    .setDescription("View or transform your village starter")
    .addSubcommand((s) =>
      s.setName("status").setDescription("View evolution progress"),
    )
    .addSubcommand((s) =>
      s
        .setName("transform")
        .setDescription("Activate Monster Evolution at level 100"),
    )
    .addSubcommand((s) =>
      s.setName("revert").setDescription("Return to the regular form"),
    ),
  new SlashCommandBuilder()
    .setName("sound")
    .setDescription("Listen to a NinjaSlice sound effect")
    .addStringOption((o) =>
      o
        .setName("cue")
        .setDescription("Sound effect")
        .setRequired(true)
        .addChoices(...soundCues.map((c) => ({ name: c.name, value: c.id }))),
    ),
  new SlashCommandBuilder()
    .setName("dragon-spawn")
    .setDescription("Event owner opens the solo Dragon event")
    .addIntegerOption((o) =>
      o
        .setName("hours")
        .setDescription("Event duration in hours, default 1")
        .setMinValue(1)
        .setMaxValue(168),
    ),
  new SlashCommandBuilder()
    .setName("dragon-stop")
    .setDescription("Event owner closes the Dragon event"),
  new SlashCommandBuilder()
    .setName("dragon-status")
    .setDescription("Check the Dragon event schedule"),
  new SlashCommandBuilder()
    .setName("battle-resume")
    .setDescription(
      "Recover your active battle after a restart or lost message",
    ),
  new SlashCommandBuilder()
    .setName("fang")
    .setDescription("View an elemental Fang artwork")
    .addStringOption((o) =>
      o
        .setName("element")
        .setDescription("Fang element")
        .setRequired(true)
        .addChoices(
          ...Object.keys(allRegions).map((e) => ({ name: e, value: e })),
        ),
    ),
  new SlashCommandBuilder()
    .setName("world")
    .setDescription("Explore regions and challenge guardians")
    .addSubcommand((s) =>
      s
        .setName("master")
        .setDescription("Speak to a village Master at the dojo")
        .addStringOption((o) =>
          o
            .setName("element")
            .setDescription("Elemental Master")
            .setRequired(true)
            .addChoices(
              ...Object.entries(allRegions)
                .filter(([id]) => !Object.hasOwn(legendary, id))
                .map(([id, r]) => ({ name: r.name, value: id })),
            ),
        )
        .addStringOption((o) =>
          o
            .setName("topic")
            .setDescription("Conversation topic")
            .addChoices(
              ...Object.keys(masterTopics).map((id) => ({
                name: id,
                value: id,
              })),
            ),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("essence")
        .setDescription("Read the world's essence records")
        .addStringOption((o) =>
          o
            .setName("record")
            .setDescription("Lore record")
            .setRequired(true)
            .addChoices(
              ...Object.entries(essenceEntries).map(([id, e]) => ({
                name: e.name,
                value: id,
              })),
            ),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("map")
        .setDescription("List regions or show their locations")
        .addStringOption((o) =>
          o
            .setName("region")
            .setDescription("Region to inspect")
            .addChoices(
              ...Object.entries(allRegions).map(([id, r]) => ({
                name: r.name,
                value: id,
              })),
            ),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("travel")
        .setDescription("Travel to a location ID from the map")
        .addStringOption((o) =>
          o
            .setName("place")
            .setDescription("Location ID from /world map")
            .setRequired(true)
            .setMaxLength(80),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("gather")
        .setDescription("Gather material at your current location"),
    )
    .addSubcommand((s) =>
      s
        .setName("forge")
        .setDescription("Forge a sword at the required Dragon Ruins location")
        .addStringOption((o) =>
          o
            .setName("step")
            .setDescription("Forging step")
            .setRequired(true)
            .addChoices(
              ...Object.keys(recipes).map((e) => ({ name: e, value: e })),
            ),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("challenge")
        .setDescription("Challenge a guardian at its sanctuary")
        .addStringOption((o) =>
          o
            .setName("element")
            .setDescription("Guardian element")
            .setRequired(true)
            .addChoices(
              ...Object.keys(allRegions).map((e) => ({ name: e, value: e })),
            ),
        ),
    )
    .addSubcommand((s) =>
      s.setName("battle").setDescription("Resume your guardian battle"),
    )
    .addSubcommand((s) =>
      s.setName("abandon").setDescription("Abandon your guardian battle"),
    )
    .addSubcommand((s) =>
      s
        .setName("pet")
        .setDescription("View or equip your Mythical Dragon")
        .addBooleanOption((o) =>
          o.setName("equipped").setDescription("Equip or unequip the dragon"),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("event")
        .setDescription("Event owner only: open or close a legendary event")
        .addStringOption((o) =>
          o
            .setName("element")
            .setDescription("Event")
            .setRequired(true)
            .addChoices(
              ...Object.keys(legendary).map((e) => ({ name: e, value: e })),
            ),
        )
        .addIntegerOption((o) =>
          o
            .setName("hours")
            .setDescription("Duration, 0 to close")
            .setRequired(true)
            .setMinValue(0)
            .setMaxValue(168),
        ),
    ),
  new SlashCommandBuilder()
    .setName("stats")
    .setDescription("View your battle statistics"),
  new SlashCommandBuilder()
    .setName("history")
    .setDescription("View your completed battles")
    .addIntegerOption((o) =>
      o
        .setName("page")
        .setDescription("Page number")
        .setMinValue(1)
        .setMaxValue(1000),
    ),
  new SlashCommandBuilder()
    .setName("settings")
    .setDescription("Manage private bot preferences")
    .addStringOption((o) =>
      o
        .setName("setting")
        .setDescription("Preference")
        .setRequired(true)
        .addChoices(
          { name: "Notifications", value: "notifications" },
          { name: "Private profile", value: "private_profile" },
        ),
    )
    .addBooleanOption((o) =>
      o
        .setName("enabled")
        .setDescription("Enable or disable")
        .setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName("achievements")
    .setDescription("View earned titles and milestones"),
  new SlashCommandBuilder()
    .setName("training")
    .setDescription("Manage persistent training")
    .addSubcommand((s) =>
      s.setName("start").setDescription("Start or resume practice"),
    )
    .addSubcommand((s) => s.setName("status").setDescription("View practice"))
    .addSubcommand((s) =>
      s.setName("abandon").setDescription("Discard practice"),
    ),
  new SlashCommandBuilder()
    .setName("explore")
    .setDescription("Choose a village encounter")
    .addStringOption((o) =>
      o
        .setName("enemy")
        .setDescription("Encounter, or leave empty for village progress")
        .setRequired(false)
        .setAutocomplete(true),
    ),
  new SlashCommandBuilder()
    .setName("companions")
    .setDescription("Manage companions")
    .addSubcommand((s) =>
      s.setName("list").setDescription("View companions and effects"),
    )
    .addSubcommand((s) =>
      s
        .setName("unlock")
        .setDescription("Unlock an element with 10 shards")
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
        .setDescription("Recruit and equip a companion")
        .addStringOption((o) =>
          o
            .setName("name")
            .setDescription("Companion")
            .setRequired(true)
            .addChoices(
              ...["Aiko", "Mira", "Sora", "Ren", "Kai", "Hayato"].map((n) => ({
                name: n,
                value: n,
              })),
            ),
        ),
    ),
  new SlashCommandBuilder()
    .setName("privacy")
    .setDescription("Manage your account data")
    .addSubcommand((s) =>
      s
        .setName("export")
        .setDescription("Download your account data privately"),
    )
    .addSubcommand((s) =>
      s
        .setName("reset")
        .setDescription(
          "Reset XP, coins and inventory; preserve rank and claims",
        )
        .addStringOption((o) =>
          o
            .setName("confirm")
            .setDescription("Type RESET to confirm")
            .setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("delete")
        .setDescription("Permanently delete account and shared battle history")
        .addBooleanOption((o) =>
          o
            .setName("confirm")
            .setDescription(
              "Confirm permanent deletion of account and shared battles",
            )
            .setRequired(true),
        ),
    ),
  new SlashCommandBuilder()
    .setName("moderation")
    .setDescription("View server moderation settings")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false),
  new SlashCommandBuilder()
    .setName("move-upgrade")
    .setDescription("Upgrade a damaging move using Element Shards")
    .addStringOption((o) =>
      o
        .setName("move")
        .setDescription("Move ID shown in /moves")
        .setRequired(true)
        .setAutocomplete(true),
    ),
  new SlashCommandBuilder()
    .setName("story")
    .setDescription("Read the NinjaSlice history")
    .addIntegerOption((o) =>
      o
        .setName("chapter")
        .setDescription("Chapter number, default 1")
        .setMinValue(1)
        .setMaxValue(12),
    ),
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
            .addChoices(
              ...trials.map((t) => ({ name: t.id, value: t.id })),
              ...Object.keys(legendary).map((e) => ({ name: e, value: e })),
            ),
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
    .setName("farm")
    .setDescription("Grow and harvest battle supplies")
    .addSubcommand((s) =>
      s.setName("status").setDescription("View your two farm plots"),
    )
    .addSubcommand((s) =>
      s
        .setName("plant")
        .setDescription("Plant a crop on an empty plot")
        .addIntegerOption((o) =>
          o
            .setName("slot")
            .setDescription("Plot number")
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(2),
        )
        .addStringOption((o) =>
          o
            .setName("crop")
            .setDescription("Crop to grow")
            .setRequired(true)
            .addChoices(
              { name: "Healing Herb (4h)", value: "healing_herb" },
              { name: "Focus Root (8h)", value: "focus_root" },
            ),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName("harvest")
        .setDescription("Collect a mature crop")
        .addIntegerOption((o) =>
          o
            .setName("slot")
            .setDescription("Plot number")
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(2),
        ),
    ),
  new SlashCommandBuilder()
    .setName("start")
    .setDescription("Create your NinjaSlice profile"),
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show NinjaSlice commands")
    .addIntegerOption((o) =>
      o
        .setName("page")
        .setDescription("Help page")
        .setMinValue(1)
        .setMaxValue(10),
    ),
  new SlashCommandBuilder()
    .setName("profile")
    .setDescription("View a player profile")
    .addUserOption((o) =>
      o.setName("user").setDescription("Player to view").setRequired(false),
    ),
  new SlashCommandBuilder()
    .setName("customize")
    .setDescription("Customize your player card")
    .addSubcommand((s) =>
      s
        .setName("set")
        .setDescription("Update your card appearance")
        .addStringOption((o) =>
          o
            .setName("title")
            .setDescription("Card title")
            .addChoices(...profileTitles.map((v) => ({ name: v, value: v }))),
        )
        .addStringOption((o) =>
          o
            .setName("color")
            .setDescription("Card accent")
            .addChoices(
              ...Object.keys(profileColors).map((v) => ({ name: v, value: v })),
            ),
        )
        .addStringOption((o) =>
          o
            .setName("background")
            .setDescription("Profile background")
            .addChoices(
              ...profileBackgrounds.map((bg) => ({
                name: bg.name,
                value: bg.id,
              })),
            ),
        )
        .addStringOption((o) =>
          o
            .setName("motto")
            .setDescription("Short motto, or a space to clear it")
            .setMaxLength(100),
        ),
    )
    .addSubcommand((s) =>
      s.setName("reset").setDescription("Restore default card appearance"),
    ),
  new SlashCommandBuilder()
    .setName("rating")
    .setDescription("Explain ranked ELO and ranks"),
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
