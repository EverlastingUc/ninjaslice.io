import { wildRoster } from "./wild-roster.mjs";
import { soundFile } from "./sound-cues.mjs";
import { starterForVillage } from "./starters.mjs";
import { masterDialogue, essenceEntry } from "./lore.mjs";
import {
  journeyModal,
  validJourney,
  welcomeMessage,
  introMessage,
} from "./onboarding.mjs";
import { chapters, storyChapter } from "./story.mjs";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EmbedBuilder } from "discord.js";
import { createAttackStore } from "./attack-store.mjs";
import { attackUpgradeCost, SHARD_RARITY } from "./attack-levels.mjs";
import { createWorldStore, WorldError } from "./world-store.mjs";
import {
  fangFile,
  fangMessage,
  guardianMessage,
  worldMap,
} from "./world-discord.mjs";
import { setInterval, clearInterval } from "node:timers";
import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  PermissionFlagsBits,
} from "discord.js";
import {
  emojiOption,
  emojiPreviewGroups,
  itemEmojiName,
  withEmoji,
} from "./discord-emoji.mjs";
import { renderBattle, renderProfileCard } from "./battle-art.mjs";
import { buildBattleEmbed } from "./battle-embed.mjs";
import { buildProfileEmbed } from "./profile-embed.mjs";
import { createTelemetry } from "./telemetry.mjs";
import { createInsights, pageNumber } from "./insights.mjs";
import { createCommandGuard } from "./command-guard.mjs";
import { companions, enemies } from "./encounters.mjs";
import { createPracticeStore, practiceActions } from "./practice.mjs";
import { createCompanionStore, companionEffects } from "./companions.mjs";
import { createPrivacyStore } from "./privacy.mjs";
import { createFarmStore, crops } from "./farm.mjs";
import { createHealthServer } from "./health.mjs";
import { loadMigrationManifest } from "./schema-status.mjs";
import { createPool, createStore } from "./db.mjs";
import { commands } from "./commands.mjs";
import { movesFor, moveCooldown, describeMove } from "./moves.mjs";
import { createElementStore } from "./element-store.mjs";
import {
  trials,
  trialActions,
  TRIAL_LEVEL,
  ELEMENT_SHARD_COST,
  equippedElements,
} from "./elements.mjs";
import { createQuestStore } from "./quest-store.mjs";
import { createRankedStore } from "./ranked.mjs";
import { rankName, RANKS } from "./rank-rules.mjs";
import { createShopStore, shopItems } from "./shop.mjs";
import { items } from "./quests.mjs";
import {
  CHAT_XP,
  createChatXpStore,
  createChatThrottle,
  eligibleChatMessage,
} from "./chat-xp.mjs";
import { villages, rewardTypes } from "./game.mjs";

if (!process.env.DISCORD_BOT_TOKEN)
  throw new Error("DISCORD_BOT_TOKEN is required.");
const pool = createPool();
const store = createStore(pool);
const attackStore = createAttackStore(pool);
const practiceStore = createPracticeStore(pool);
const companionStore = createCompanionStore(pool);
const privacyStore = createPrivacyStore(pool);
const farmStore = createFarmStore(pool);
const worldStore = createWorldStore(pool);
const insights = createInsights(pool);
const commandGuard = createCommandGuard(pool);
const telemetry = createTelemetry();
const metricsTimer = setInterval(() => telemetry.flush(), 60000);
metricsTimer.unref();
const elementStore = createElementStore(pool);
const questStore = createQuestStore(pool);
const shopStore = createShopStore(pool);
const rankedStore = createRankedStore(pool);
const chatXp = createChatXpStore(pool);
const throttleChat = createChatThrottle();
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});
const health = { ready: false, stopping: false };
let healthServer;
if (process.env.PORT) {
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("PORT must be a valid TCP port.");
  const manifest = await loadMigrationManifest();
  healthServer = createHealthServer(pool, () => health, manifest);
  healthServer.listen(port, "0.0.0.0");
}
const privateReply = { flags: MessageFlags.Ephemeral };
const noMentions = { parse: [] };
function button(label, id, style = ButtonStyle.Secondary) {
  return new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
}
function row(...buttons) {
  return new ActionRowBuilder().addComponents(...buttons);
}
function battleMessage(b) {
  const s = b.state;
  const actor = s.turn;
  const neutralActions =
    s.moveVersion >= 1 ? ["attack", "guard"] : ["attack", "skill", "guard"];
  const components =
    b.status === "complete"
      ? []
      : [
          row(
            ...neutralActions.map((action) =>
              button(
                action[0].toUpperCase() + action.slice(1),
                "ns:a:" + b.id + ":" + s.version + ":" + action,
                action === "attack"
                  ? ButtonStyle.Primary
                  : ButtonStyle.Secondary,
              ),
            ),
          ),
        ];
  if (b.status !== "complete" && s.moveVersion >= 1) {
    const choices = movesFor(
      s.elements?.[actor],
      s.moveVersion,
      s.levels?.[actor] ?? 1,
    );
    for (let offset = 0; offset < choices.length; offset += 5)
      components.push(
        row(
          ...choices.slice(offset, offset + 5).map((move) => {
            const cooldown = moveCooldown(s, actor, move.id);
            const moveButton = button(
              move.name + (cooldown ? " (" + cooldown + ")" : ""),
              "ns:a:" + b.id + ":" + s.version + ":" + move.id,
              ButtonStyle.Secondary,
            ).setDisabled(cooldown > 0 || s.energy[actor] < move.cost);
            const icon = emojiOption(
              move.id.endsWith("_fang") ? move.element + "_fang" : move.element,
            );
            return icon ? moveButton.setEmoji(icon) : moveButton;
          }),
        ),
      );
  }
  const embed = buildBattleEmbed(b);
  const files = [
    new AttachmentBuilder(renderBattle(b), { name: "battle.png" }),
  ];
  embed.setImage("attachment://battle.png");
  if (s.kind === "wild" && s.enemyId && /^[a-z0-9_]+$/.test(s.enemyId)) {
    const portrait = fileURLToPath(
      new URL("./assets/wild/" + s.enemyId + ".png", import.meta.url),
    );
    if (existsSync(portrait)) {
      files.push(new AttachmentBuilder(portrait, { name: "wild.png" }));
      embed.setThumbnail("attachment://wild.png");
    }
  }
  if (s.lastFangElement) {
    files.push(fangFile(s.lastFangElement));
    embed.setThumbnail("attachment://fang.webp");
  }
  return {
    content: null,
    components,
    attachments: [],
    files,
    embeds: [embed],
    allowedMentions: noMentions,
  };
}
function practiceMessage(p) {
  const s = p.state;
  return {
    content:
      "Training · Turn " +
      s.turn +
      "\nHP: " +
      s.hp +
      " · Training target: " +
      s.dummy +
      " · Energy: " +
      s.energy +
      "\n" +
      s.log +
      " · " +
      s.status,
    components:
      s.status !== "active"
        ? []
        : [
            row(
              ...practiceActions.map((a) =>
                button(
                  a,
                  "ns:t:" + p.id + ":" + s.turn + ":" + a,
                  ButtonStyle.Secondary,
                ),
              ),
            ),
          ],
    allowedMentions: noMentions,
  };
}
function trialMessage(t) {
  const s = t.state;
  const trial = trials.find((entry) => entry.id === t.element);
  return {
    content:
      trial.name +
      " · " +
      trial.enemy +
      "\nHP: " +
      s.hp +
      " · Enemy HP: " +
      s.enemyHp +
      " · Energy: " +
      s.energy +
      " · Turn: " +
      s.turns +
      "\n" +
      s.log +
      (s.status === "won"
        ? "\nElement permanently unlocked. Use /element equip."
        : s.status === "failed"
          ? "\nTrial failed. Start a new trial to retry."
          : ""),
    components:
      s.status !== "active"
        ? []
        : [
            row(
              ...trialActions.map((action) =>
                button(
                  action[0].toUpperCase() + action.slice(1),
                  "ns:e:" + t.id + ":" + s.turns + ":" + action,
                  action === "skill"
                    ? ButtonStyle.Primary
                    : ButtonStyle.Secondary,
                ),
              ),
            ),
          ],
    allowedMentions: noMentions,
  };
}
function invitation(b) {
  return {
    content:
      "<@" +
      b.p1 +
      "> challenges <@" +
      b.p2 +
      "> to a duel. Invitation expires in 10 minutes.",
    components: [
      row(
        button("Accept", "ns:d:" + b.id + ":yes", ButtonStyle.Success),
        button("Decline", "ns:d:" + b.id + ":no", ButtonStyle.Danger),
      ),
    ],
    allowedMentions: noMentions,
  };
}
const publicErrors = new Set([
  "Invalid practice action.",
  "This practice button is unavailable or stale.",
  "Unknown companion.",
  "Win three battles to recruit a companion.",
  "Win three encounters in this village to unlock its veteran.",
  "Confirm account deletion explicitly.",
  "Finish your active battles before deleting your account.",
  "Export too large.",
  "Invalid elemental move.",
  "Choose an unlocked damaging move of your equipped element.",
  "Attack is already at maximum level.",
  "This move is on cooldown.",
  "Move level requirement not met.",
  "Unknown element.",
  "Element already unlocked.",
  "Element trials require level 3.",
  "Not enough Element Shards.",
  "Finish or abandon your active trial first.",
  "This trial button is unavailable or stale.",
  "Invalid trial action.",
  "HP is already full.",
  "Element is locked.",
  "Create a NinjaSlice profile with /start first.",
  "Choose another player.",
  "A player already has an active or pending battle.",
  "This invitation is unavailable.",
  "This battle is unavailable.",
  "It is not your turn or this button is stale.",
  "Not enough energy. Use Guard to recover energy.",
  "Invalid action.",
  "Invalid starter selection.",
  "Travel to this creature's region first.",
  "Monster Evolution requires level 100.",
  "Finish your active battle first.",
  "Unknown quest.",
  "Quest is not complete.",
  "Quest already claimed.",
  "Invalid purchase.",
  "Not enough Ninja Coins.",
  "Inventory stack limit reached.",
  "This item cannot be used.",
  "Start a wild battle before using an item.",
  "You do not own this item.",
  "HP is already full.",
  "Energy is already full.",
  "Finish or abandon your guardian battle first.",
]);
function safeError(e) {
  if (e instanceof WorldError) return e.message;
  if (publicErrors.has(e?.message)) return e.message;
  console.error(
    "NinjaSlice interaction failed:",
    e?.code ?? e?.name ?? "unknown",
  );
  return "Something went wrong. Try again later.";
}
client.on(Events.MessageCreate, async (message) => {
  if (
    !eligibleChatMessage(message) ||
    !throttleChat(message.guildId, message.author.id)
  )
    return;
  try {
    await chatXp.award(message.guildId, message.author.id, message.id);
  } catch (e) {
    console.error(
      "Chat XP processing failed:",
      e?.code ?? e?.name ?? "unknown",
    );
  }
});
let rankedTimer;
let commandLimitTimer;
client.on(Events.ShardDisconnect, () => {
  health.ready = false;
});
client.on(Events.ShardReady, () => {
  health.ready = client.isReady();
});
client.on(Events.ShardResume, () => {
  health.ready = client.isReady();
});
client.once(Events.ClientReady, (c) => {
  health.ready = true;
  console.log("NinjaSlice connected as " + c.user.tag);
  const sweep = () =>
    Promise.all([
      rankedStore
        .settleExpired()
        .catch((e) =>
          console.error("Ranked settlement failed:", e?.code ?? e?.name),
        ),
    ]);
  void sweep();
  rankedTimer = setInterval(sweep, 30000);
  rankedTimer.unref();
  const sweepCommandLimits = () =>
    commandGuard
      .sweep()
      .catch((error) =>
        console.error(
          "Command limit cleanup failed:",
          error?.code ?? error?.name,
        ),
      );
  void sweepCommandLimits();
  commandLimitTimer = setInterval(sweepCommandLimits, 60000);
  commandLimitTimer.unref();
});
client.on(Events.InteractionCreate, async (i) => {
  const started = Date.now();
  let failed = false;
  if (i.isAutocomplete() && i.commandName === "explore") {
    const q = i.options.getFocused().toLowerCase();
    await i
      .respond(
        enemies
          .filter((e) => e.name.toLowerCase().includes(q) || e.id.includes(q))
          .slice(0, 25)
          .map((e) => ({ name: e.name, value: e.id })),
      )
      .catch(() => {});
    return;
  }
  if (i.isAutocomplete() && i.commandName === "move-upgrade") {
    try {
      const s = await elementStore.status(i.user.id);
      const search = i.options.getFocused().toLowerCase();
      await i.respond(
        movesFor(s.equipped, 4)
          .filter(
            (m) =>
              m.damage > 0 &&
              (m.name.toLowerCase().includes(search) || m.id.includes(search)),
          )
          .map((m) => ({ name: m.name, value: m.id }))
          .slice(0, 25),
      );
    } catch {
      await i.respond([]).catch(() => {});
    }
    return;
  }
  if (i.isModalSubmit() && i.customId.startsWith("ns:s:")) {
    try {
      if (i.customId !== "ns:s:" + i.user.id + ":journey") {
        await i.reply({
          ...privateReply,
          content: "This setup belongs to another player.",
        });
        return;
      }
      await i.deferReply(privateReply);
      const name = i.fields.getTextInputValue("name").trim();
      const [village] = i.fields.getStringSelectValues("village");
      const starter = starterForVillage(village)?.id;
      if (!validJourney(name, village, starter)) {
        await i.editReply(
          "Invalid name or selection. Run /start to try again.",
        );
        return;
      }
      const player = await store.setup(i.user.id, village, "Aiko", "Ren", {
        name,
        starter,
      });
      await i.editReply(
        player
          ? welcomeMessage(name, village, starter, i.user.id)
          : {
              content: "Your profile already exists. Use /profile.",
              allowedMentions: noMentions,
            },
      );
    } catch {
      if (i.deferred)
        await i
          .editReply("Could not create your profile. Try /start again.")
          .catch(() => {});
      else
        await i
          .reply({ ...privateReply, content: "Could not open setup." })
          .catch(() => {});
    }
    return;
  }
  if (!i.isChatInputCommand() && !i.isButton() && !i.isStringSelectMenu())
    return;
  if (!i.isChatInputCommand() && !i.customId.startsWith("ns:")) return;
  try {
    if (i.isChatInputCommand()) {
      const name = i.commandName,
        id = i.user.id;
      if (!(await commandGuard.allow(id))) {
        await i.reply({
          ...privateReply,
          content: "Too many commands. Try again in a minute.",
        });
        return;
      }
      if (name === "start") {
        const existing = await store.profile(id);
        if (existing)
          await i.reply({
            ...privateReply,
            content: "Your profile already exists. Use /profile.",
          });
        else await i.showModal(journeyModal(id, i.user.username));
        return;
      }
      await i.deferReply(
        ["privacy", "settings", "farm"].includes(name) ? privateReply : {},
      );
      if (name === "dragon-spawn") {
        const end = await worldStore.spawnDragon(
          id,
          i.options.getInteger("hours") ?? 1,
        );
        await i.editReply({
          embeds: [
            {
              title: "Mythical Dragon Event",
              description:
                "The Dragon has awakened. Eligible players can enter Dragon Ruins and fight their own Dragon.\nEnds <t:" +
                Math.floor(new Date(end).getTime() / 1000) +
                ":R>.",
            },
          ],
          allowedMentions: noMentions,
        });
      } else if (name === "dragon-stop") {
        await worldStore.event(id, "dragon", 0);
        await i.editReply("The Dragon event is closed.");
      } else if (name === "dragon-status") {
        const end = await worldStore.dragonEventStatus();
        await i.editReply(
          end
            ? "Mythical Dragon event is open until <t:" +
                Math.floor(new Date(end).getTime() / 1000) +
                ":F>."
            : "The Mythical Dragon event is closed.",
        );
      } else if (name === "fang") {
        await i.editReply(fangMessage(i.options.getString("element", true)));
      } else if (name === "world") {
        const action = i.options.getSubcommand();
        if (action === "master") {
          const element = i.options.getString("element", true);
          await worldStore.masterLocation(id, element);
          await i.editReply(
            masterDialogue(
              element,
              i.options.getString("topic") ?? "introduction",
            ),
          );
        } else if (action === "essence") {
          await i.editReply(essenceEntry(i.options.getString("record", true)));
        } else if (action === "map")
          await i.editReply(
            worldMap(await worldStore.map(id), i.options.getString("region")),
          );
        else if (action === "travel") {
          const p = await worldStore.travel(
            id,
            i.options.getString("place", true),
          );
          await i.editReply("Arrived at " + p.name + ".");
        } else if (action === "gather") {
          const item = await worldStore.gather(id);
          await i.editReply(
            "Collected " +
              withEmoji(itemEmojiName(item), items[item].name) +
              ".",
          );
        } else if (action === "forge") {
          const item = await worldStore.craft(
            id,
            i.options.getString("step", true),
          );
          await i.editReply(
            "Crafted " + withEmoji(itemEmojiName(item), items[item].name) + ".",
          );
        } else if (action === "event") {
          const end = await worldStore.event(
            id,
            i.options.getString("element", true),
            i.options.getInteger("hours", true),
          );
          await i.editReply(
            end
              ? "Event opened until " + new Date(end).toISOString()
              : "Event closed.",
          );
        } else if (action === "challenge") {
          const battle = await worldStore.challenge(
            id,
            i.options.getString("element", true),
          );
          await i.editReply(guardianMessage(id, battle));
        } else if (action === "battle") {
          const battle = await worldStore.status(id);
          await i.editReply(
            battle ? guardianMessage(id, battle) : "No active guardian battle.",
          );
        } else if (action === "abandon") {
          await i.editReply(
            (await worldStore.abandon(id))
              ? "Guardian battle abandoned."
              : "No active guardian battle.",
          );
        } else if (action === "pet") {
          const equipped = await worldStore.pet(
            id,
            i.options.getBoolean("equipped"),
          );
          await i.editReply(
            "Mythical Dragon · " + (equipped ? "Equipped" : "Not equipped"),
          );
        }
      } else if (name === "stats" || name === "achievements") {
        const stats = await insights.stats(id);
        await i.editReply(
          name === "stats"
            ? "Battles: " +
                stats.total +
                " · Wins: " +
                stats.wins +
                " · Losses: " +
                stats.losses +
                " · Win rate: " +
                stats.winRate +
                "%"
            : "Achievements\n" +
                (stats.wins >= 1 ? "First Victory" : "First Victory · locked") +
                "\n" +
                (stats.wins >= 10
                  ? "Veteran · earned"
                  : "Veteran · " + stats.wins + "/10"),
        );
      } else if (name === "history") {
        const page = pageNumber(i.options.getInteger("page") ?? 1);
        const rows = await insights.history(id, page);
        await i.editReply(
          "Battle history · Page " +
            page +
            "\n" +
            (rows.length
              ? rows
                  .map(
                    (b) =>
                      b.id +
                      " · " +
                      new Date(b.created_at).toISOString().slice(0, 10) +
                      " · " +
                      (b.state.mode ?? b.state.kind) +
                      " · " +
                      ((
                        b.winner
                          ? b.winner === id
                          : (b.p1 === id && b.state.hp[1] === 0) ||
                            (b.p2 === id && b.state.hp[0] === 0)
                      )
                        ? "Win"
                        : "Loss"),
                  )
                  .join("\n")
              : "No completed battles on this page."),
        );
      } else if (name === "settings") {
        const key = i.options.getString("setting", true);
        const prefs = await insights.preferences(id, {
          [key]: i.options.getBoolean("enabled", true),
        });
        await i.editReply(
          "Notifications: " +
            prefs.notifications +
            " · Private profile: " +
            prefs.private_profile,
        );
      } else if (name === "training") {
        const action = i.options.getSubcommand();
        if (action === "abandon")
          await i.editReply(
            (await practiceStore.abandon(id))
              ? "Practice discarded."
              : "No practice session.",
          );
        else {
          const p =
            action === "start"
              ? await practiceStore.start(id)
              : await practiceStore.status(id);
          await i.editReply(p ? practiceMessage(p) : "Use /training start.");
        }
      } else if (name === "explore") {
        const enemy = i.options.getString("enemy");
        if (enemy)
          await i.editReply(battleMessage(await store.begin(id, null, enemy)));
        else {
          const homes = [
            "aquamarine",
            "flamecrest",
            "verdantia",
            "voltaris",
            "frostheim",
            "stonehaven",
            "cloudspire",
            "ironhold",
          ];
          await i.editReply({
            embeds: [
              {
                title: "Wild encounters",
                description:
                  "Use /explore and select a creature. Normal creatures occur in every region.",
                fields: [
                  {
                    name: "Normal",
                    value: wildRoster
                      .filter((e) => e.type === "normal")
                      .map((e) => e.name)
                      .join(", "),
                  },
                  ...homes.map((home) => ({
                    name: home[0].toUpperCase() + home.slice(1),
                    value: wildRoster
                      .filter((e) => e.village === home)
                      .map((e) => e.name)
                      .join(", "),
                  })),
                ],
              },
            ],
          });
        }
      } else if (name === "companions") {
        if (i.options.getSubcommand() === "equip") {
          const name = await companionStore.equip(
            id,
            i.options.getString("name", true),
          );
          await i.editReply(name + " recruited for wild encounters.");
        } else {
          const status = await companionStore.status(id);
          await i.editReply(
            "Recruit after 3 wins. Equipped: " +
              (status.name ?? "None") +
              "\n" +
              Object.values(companions)
                .flatMap((group) =>
                  Object.entries(group).map(
                    ([n, b]) =>
                      n +
                      " · " +
                      b +
                      " · Shield " +
                      companionEffects[n].shield +
                      " / Bonus energy " +
                      companionEffects[n].energy,
                  ),
                )
                .join("\n"),
          );
        }
      } else if (name === "farm") {
        const action = i.options.getSubcommand();
        if (action === "plant") {
          const plot = await farmStore.plant(
            id,
            i.options.getInteger("slot", true),
            i.options.getString("crop", true),
          );
          await i.editReply(
            "Planted " +
              crops[plot.crop].name +
              ". Ready <t:" +
              Math.floor(new Date(plot.ready_at).getTime() / 1000) +
              ":R>.",
          );
        } else if (action === "harvest") {
          const item = await farmStore.harvest(
            id,
            i.options.getInteger("slot", true),
          );
          await i.editReply(
            "Harvested and prepared 1 " + items[item].name + ".",
          );
        } else {
          const plots = await farmStore.status(id);
          await i.editReply({
            embeds: [
              {
                title: "NinjaSlice · Farm",
                color: 0x40b878,
                fields: plots.map((p) => ({
                  name: "Plot " + p.slot,
                  value: p.crop
                    ? crops[p.crop].name +
                      " · <t:" +
                      Math.floor(new Date(p.planted_ready).getTime() / 1000) +
                      ":R>"
                    : p.next_plant_at && new Date(p.next_plant_at) > new Date()
                      ? "Empty · available <t:" +
                        Math.floor(new Date(p.next_plant_at).getTime() / 1000) +
                        ":R>"
                      : "Empty",
                })),
                footer: { text: "Use /farm plant or /farm harvest." },
              },
            ],
          });
        }
      } else if (name === "privacy") {
        if (i.options.getSubcommand() === "reset") {
          await privacyStore.resetProgress(
            id,
            i.options.getString("confirm", true),
          );
          await i.editReply(
            "XP, coins, inventory and farm crops reset. Rank, village, unlocked elements and claim history are preserved.",
          );
        } else if (i.options.getSubcommand() === "export") {
          const data = JSON.stringify(
            await privacyStore.exportData(id),
            null,
            2,
          );
          if (Buffer.byteLength(data) > 8000000)
            throw new Error("Export too large.");
          await i.editReply({
            content: "Your account export.",
            files: [
              new AttachmentBuilder(Buffer.from(data), {
                name: "ninjaslice-data.json",
              }),
            ],
          });
        } else {
          await privacyStore.deleteAccount(
            id,
            i.options.getBoolean("confirm", true),
          );
          await i.editReply(
            "Account and associated shared battle records deleted. Opponent ratings remain unchanged.",
          );
        }
      } else if (name === "moderation") {
        if (
          !i.inGuild() ||
          !i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)
        ) {
          await i.editReply("Manage Server permission is required.");
          return;
        }
        await insights.audit(i.guildId, id, "view_moderation");
        await i.editReply(
          "Server chat XP: " +
            (await chatXp.enabled(i.guildId)) +
            ". Use /chatxp to change it.",
        );
      } else if (name === "story") {
        const player = await store.profile(id);
        if (!player) {
          await i.editReply("Create a NinjaSlice profile with /start first.");
          return;
        }
        const number = i.options.getInteger("chapter") ?? 1;
        const chapter = storyChapter(number, player.wins);
        if (!chapter) {
          await i.editReply(
            "This chapter requires " + chapters[number - 1].wins + " wins.",
          );
          return;
        }
        const embed = new EmbedBuilder()
          .setTitle("Chapter " + number + " · " + chapter.title)
          .setDescription(chapter.text)
          .setColor(0x64748b)
          .setFooter({ text: "Chapter " + number + " / " + chapters.length });
        const artwork = fileURLToPath(
          new URL(
            "./assets/story/chapter_" +
              String(number).padStart(2, "0") +
              ".png",
            import.meta.url,
          ),
        );
        const files = existsSync(artwork)
          ? [new AttachmentBuilder(artwork, { name: "story.png" })]
          : [];
        if (files.length) embed.setImage("attachment://story.png");
        await i.editReply({ embeds: [embed], files });
      } else if (name === "move-upgrade") {
        const result = await attackStore.upgrade(
          id,
          i.options.getString("move", true),
        );
        await i.editReply(
          result.name +
            " upgraded to Lv. " +
            result.level +
            " for " +
            result.cost +
            " Element Shards.",
        );
      } else if (name === "moves") {
        const s = await elementStore.status(id);
        const levels = await attackStore.levels(id);
        await i.editReply(
          "Equipped: " +
            withEmoji(s.equipped, s.equipped) +
            "\n" +
            movesFor(s.equipped, 4)
              .map((m) => {
                const level = levels[m.id] ?? 1;
                const cost = attackUpgradeCost(level);
                return (
                  describeMove(m) +
                  " · ID: " +
                  m.id +
                  " · Lv. " +
                  level +
                  (m.damage > 0
                    ? " · Next: " +
                      (cost ?? "MAX") +
                      " " +
                      SHARD_RARITY +
                      " shards"
                    : "")
                );
              })
              .join("\n"),
        );
      } else if (name === "element") {
        const action = i.options.getSubcommand();
        if (action === "trial") {
          await i.editReply(
            trialMessage(
              await elementStore.start(
                id,
                i.options.getString("element", true),
              ),
            ),
          );
        } else if (action === "unlock") {
          const element = await elementStore.unlock(
            id,
            i.options.getString("element", true),
          );
          await i.editReply("Unlocked " + element + ". Use /element equip.");
        } else if (action === "equip") {
          const element = await elementStore.equip(
            id,
            i.options.getString("element", true),
          );
          await i.editReply("Equipped " + element + " for future battles.");
        } else if (action === "abandon") {
          await i.editReply(
            (await elementStore.abandon(id))
              ? "Trial abandoned."
              : "No active trial.",
          );
        } else {
          const s = await elementStore.status(id);
          const content =
            "Starting element: " +
            withEmoji(s.starter, s.starter) +
            "\n" +
            withEmoji("element_shard", "Element Shards") +
            ": " +
            s.shards +
            "\nEquipped: " +
            withEmoji(s.equipped, s.equipped) +
            "\nUnlocked: " +
            [s.starter, ...s.unlocked].map((e) => withEmoji(e, e)).join(", ") +
            "\nTrials require level " +
            TRIAL_LEVEL +
            ". Unlock cost: " +
            ELEMENT_SHARD_COST +
            " " +
            withEmoji("element_shard", "shards") +
            ". Earn 1 per wild win or 3 from /daily.\n" +
            trials
              .map(
                (t) =>
                  withEmoji(t.id, t.name) + " · " + t.id + " · " + t.objective,
              )
              .join("\n") +
            "\nUse /moves to view equipped moves.";
          await i.editReply(
            s.trial
              ? {
                  ...trialMessage(s.trial),
                  content: content + "\n\n" + trialMessage(s.trial).content,
                }
              : content,
          );
        }
      } else if (name === "ranked") {
        const action = i.options.getSubcommand();
        if (action === "join") {
          const result = await rankedStore.join(id);
          if (
            result.battle &&
            (await insights.notifyEnabled(result.battle.p1).catch(() => false))
          ) {
            void client.users
              .fetch(result.battle.p1)
              .then((u) =>
                u.send(
                  "A ranked match is ready. Open /ranked status in NinjaSlice.",
                ),
              )
              .catch(() => {});
          }
          await i.editReply(
            result.battle
              ? battleMessage(result.battle)
              : "Queued for ranked play. Use /ranked status to check for a match.",
          );
        } else if (action === "cancel") {
          await i.editReply(
            (await rankedStore.cancel(id))
              ? "Ranked queue cancelled."
              : "You are not in the queue.",
          );
        } else {
          const s = await rankedStore.status(id);
          if (s.battle) await i.editReply(battleMessage(s.battle));
          else
            await i.editReply(
              "Rank: " +
                s.rank +
                " · Rating: " +
                s.rating +
                " · W/L: " +
                s.wins +
                "/" +
                s.losses +
                (s.queue ? "\nQueued." : "\nNot queued.") +
                (s.last
                  ? "\nLast result: " +
                    (s.last.winner === id
                      ? "+" + s.last.winner_delta
                      : "-" + s.last.loser_delta) +
                    " rating."
                  : ""),
            );
        }
      } else if (name === "leaderboard") {
        const rows = await rankedStore.leaderboard();
        await i.editReply({
          content: rows.length
            ? rows
                .map(
                  (r, i) =>
                    i +
                    1 +
                    ". <@" +
                    r.discord_id +
                    "> · " +
                    r.rating +
                    " · " +
                    rankName(r.rating, r.matches),
                )
                .join("\n")
            : "No ranked results yet.",
          allowedMentions: noMentions,
        });
      } else if (name === "shop") {
        await i.editReply(
          shopItems
            .map(
              (item) =>
                items[item.id].name +
                " · " +
                item.price +
                " coins\n" +
                items[item.id].description,
            )
            .join("\n"),
        );
      } else if (name === "buy") {
        const receipt = await shopStore.buy(
          id,
          i.options.getString("item", true),
          i.options.getInteger("quantity") ?? 1,
        );
        await i.editReply(
          "Purchased " +
            receipt.quantity +
            " × " +
            receipt.name +
            " for " +
            receipt.cost +
            " Ninja Coins.",
        );
      } else if (name === "use") {
        await i.editReply(
          battleMessage(
            await shopStore.use(id, i.options.getString("item", true)),
          ),
        );
      } else if (name === "quests") {
        const list = await questStore.list(id);
        await i.editReply(
          list
            .map(
              (q) =>
                q.name +
                " · " +
                q.progress +
                "/" +
                q.target +
                (q.claimed
                  ? " · Claimed"
                  : q.progress >= q.target
                    ? " · Ready to claim"
                    : "") +
                (q.daily ? " · Daily" : ""),
            )
            .join("\n") + "\nUse /quest claim to collect rewards.",
        );
      } else if (name === "inventory") {
        const list = await questStore.inventory(id);
        await i.editReply(
          list.length
            ? list
                .map((item) =>
                  withEmoji(
                    itemEmojiName(item.item_id),
                    item.name + " × " + item.quantity,
                  ),
                )
                .join("\n")
            : "Inventory is empty. Complete /quests to earn items.",
        );
      } else if (name === "quest") {
        const reward = await questStore.claim(
          id,
          i.options.getString("id", true),
        );
        await i.editReply(
          "Quest claimed. +" +
            reward.xp +
            " XP, +" +
            reward.coins +
            " coins, " +
            reward.item +
            ".",
        );
      } else if (name === "chatxp") {
        if (
          !i.inGuild() ||
          !i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)
        ) {
          await i.editReply("Manage Server permission is required.");
          return;
        }
        const action = i.options.getString("action", true);
        if (!["enable", "disable", "status"].includes(action)) {
          await i.editReply("Invalid setting.");
          return;
        }
        if (action !== "status")
          await chatXp.configure(i.guildId, i.user.id, action === "enable");
        const enabled = await chatXp.enabled(i.guildId);
        await i.editReply(
          "Chat XP: " +
            (enabled ? "enabled" : "disabled") +
            ". " +
            CHAT_XP.xp +
            " XP per eligible message, at most once every " +
            CHAT_XP.cooldownSeconds +
            " seconds and " +
            CHAT_XP.dailyAwards +
            " awards per UTC day per server. No message content is stored.",
        );
      } else if (name === "help") {
        const page = i.options.getInteger("page") ?? 1;
        const size = 10;
        const pages = Math.ceil(commands.length / size);
        if (page > pages)
          throw new Error("Choose a page between 1 and " + pages + ".");
        await i.editReply({
          embeds: [
            {
              color: 0x269bea,
              title: "NinjaSlice · Command guide",
              description: commands
                .slice((page - 1) * size, page * size)
                .map((c) => "**/" + c.name + "** — " + c.description)
                .join("\n"),
              ...(page === 1
                ? {
                    fields: emojiPreviewGroups().map((value, index) => ({
                      name: ["Element symbols", "Fangs", "Items and shards"][
                        index
                      ],
                      value,
                    })),
                  }
                : {}),
              footer: {
                text: "Page " + page + "/" + pages + " · /help page:<number>",
              },
            },
          ],
          allowedMentions: noMentions,
        });
      } else if (name === "village") {
        await i.editReply(
          villages
            .map((v) => withEmoji(v.element, v.name + " · " + v.element))
            .join("\n") + "\nChoose once with /start.",
        );
      } else if (name === "rewards") {
        await i.editReply(
          "Claim /daily, /weekly, /monthly or /yearly. Resets use UTC calendar periods; weeks start Monday.",
        );
      } else if (name === "rating") {
        await i.editReply({
          embeds: [
            {
              color: 0x64748b,
              title: "NinjaSlice · Ranked rating",
              description:
                "Start at 1,000 ELO. Use /ranked join to enter matchmaking. Only completed ranked duels change rating. Beating a stronger opponent earns more points. Losing to a weaker opponent costs more points, subject to the 100 ELO floor.",
              fields: [
                {
                  name: "Placements",
                  value: "Complete 5 ranked matches to receive a named rank.",
                },
                {
                  name: "Rank thresholds",
                  value: RANKS.map(
                    ([minimum, title]) =>
                      title + ": " + minimum.toLocaleString("en-US"),
                  ).join("\n"),
                },
              ],
            },
          ],
          allowedMentions: noMentions,
        });
      } else if (name === "customize") {
        const reset = i.options.getSubcommand() === "reset";
        const input = {};
        if (!reset) {
          for (const key of ["title", "color", "motto", "background"]) {
            const value = i.options.getString(key);
            if (value !== null) input[key] = value;
          }
        }
        await insights.customize(id, input, reset);
        await i.editReply(
          "Profile appearance updated. Use /profile to view it.",
        );
      } else if (name === "profile") {
        const target = i.options.getUser("user") ?? i.user;
        if (
          target.id !== id &&
          !(await insights.profileVisibility(target.id))
        ) {
          await i.editReply("This player has a private profile.");
          return;
        }
        const p = await store.profile(target.id);
        if (!p) await i.editReply("This player has no NinjaSlice profile yet.");
        else {
          const [stats, ranking] = await Promise.all([
            insights.stats(target.id),
            insights.profileRank(target.id),
          ]);
          const [equipped] = await equippedElements(pool, [target.id]);
          const user = {
            name: p.display_name ?? target.globalName ?? target.username,
            avatar: target.displayAvatarURL({ size: 256 }),
            element: equipped,
          };
          await i.editReply({
            embeds: [
              {
                ...buildProfileEmbed(p, stats, ranking, user),
                image: { url: "attachment://profile.png" },
              },
            ],
            files: [
              new AttachmentBuilder(
                renderProfileCard(p, stats, ranking, user),
                { name: "profile.png" },
              ),
            ],
            allowedMentions: noMentions,
          });
        }
      } else if (rewardTypes.includes(name)) {
        const reward = await store.claim(id, name);
        await i.editReply(
          reward
            ? "Claimed " +
                reward.xp +
                " XP and " +
                reward.coins +
                " Ninja Coins." +
                (name === "daily"
                  ? " +3 " + withEmoji("element_shard", "Element Shards") + "."
                  : "")
            : "Already claimed for this UTC period.",
        );
      } else if (name === "battle-resume") {
        const b = await store.resume(id);
        await i.editReply(
          b
            ? b.status === "pending"
              ? invitation(b)
              : battleMessage(b)
            : "No active battle found.",
        );
      } else if (name === "starter") {
        const action = i.options.getSubcommand();
        const p = await store.starterStatus(
          id,
          action === "status" ? null : action === "transform",
        );
        const art = fileURLToPath(
          new URL("./assets/starters/" + p.image, import.meta.url),
        );
        const embed = {
          title: "Starter · " + p.name,
          description: p.stages.join(" → ") + " → Monster " + p.stages[2],
          fields: [
            { name: "Level", value: String(p.level), inline: true },
            { name: "Stage", value: String(p.stage), inline: true },
            {
              name: "Monster Evolution",
              value: p.transformed
                ? "Active"
                : p.canTransform
                  ? "Available"
                  : "Unlocks at level 100",
            },
          ],
        };
        const files = existsSync(art)
          ? [new AttachmentBuilder(art, { name: "starter.png" })]
          : [];
        if (files.length) embed.image = { url: "attachment://starter.png" };
        await i.editReply({
          embeds: [embed],
          files,
          allowedMentions: noMentions,
        });
      } else if (name === "sound") {
        const file = soundFile(i.options.getString("cue", true));
        await i.editReply({
          files: [new AttachmentBuilder(file.path, { name: file.name })],
          allowedMentions: noMentions,
        });
      } else if (name === "wild") {
        await i.editReply(battleMessage(await store.begin(id)));
      } else if (name === "battle") {
        const target = i.options.getUser("user", true);
        if (target.bot) throw new Error("Choose another player.");
        await i.editReply(invitation(await store.begin(id, target.id)));
      } else await i.editReply("Unknown command.");
      return;
    }
    const parts = i.customId.split(":");
    if (parts[1] === "r" && i.isButton()) {
      await i.reply({
        ...privateReply,
        content:
          "Shared Dragon raids are retired. Use /world challenge for your solo Dragon.",
      });
      return;
    }
    if (parts[1] === "s" && parts[2] !== i.user.id) {
      await i.reply({
        ...privateReply,
        content: "This setup belongs to another player.",
      });
      return;
    }
    if (parts[1] === "intro") {
      if (parts[2] !== i.user.id || !i.isButton()) {
        await i.reply({
          ...privateReply,
          content: "This introduction belongs to another player.",
        });
        return;
      }
      const player = await store.profile(i.user.id);
      const scene = player && introMessage(player, Number(parts[3]));
      if (!scene) {
        await i.reply({
          ...privateReply,
          content: "Introduction unavailable.",
        });
        return;
      }
      await i.update(scene);
      return;
    }
    await i.deferUpdate();
    if (parts[1] === "w" && i.isButton()) {
      if (parts[2] !== i.user.id)
        throw new WorldError("This guardian battle belongs to another player.");
      const battle = await worldStore.act(
        i.user.id,
        Number(parts[3]),
        parts[4],
      );
      await i.editReply(guardianMessage(i.user.id, battle));
    } else if (parts[1] === "t" && i.isButton()) {
      await i.editReply(
        practiceMessage(
          await practiceStore.act(
            i.user.id,
            parts[2],
            Number(parts[3]),
            parts[4],
          ),
        ),
      );
    } else if (parts[1] === "e" && i.isButton()) {
      await i.editReply(
        trialMessage(
          await elementStore.act(
            i.user.id,
            parts[2],
            Number(parts[3]),
            parts[4],
          ),
        ),
      );
    } else if (parts[1] === "d" && i.isButton()) {
      const b = await store.respond(parts[2], i.user.id, parts[3] === "yes");
      await i.editReply(
        b.status === "active"
          ? battleMessage(b)
          : {
              content: "Duel declined.",
              attachments: [],
              components: [],
              allowedMentions: noMentions,
            },
      );
    } else if (parts[1] === "a" && i.isButton()) {
      const b = await store.act(
        parts[2],
        i.user.id,
        Number(parts[3]),
        parts[4],
      );
      await i.editReply(battleMessage(b));
    }
  } catch (e) {
    failed = true;
    const content = safeError(e);
    if (i.deferred || i.replied)
      await i.followUp({ ...privateReply, content }).catch(() => {});
    else await i.reply({ ...privateReply, content }).catch(() => {});
  } finally {
    telemetry.record(Date.now() - started, failed);
  }
});
async function shutdown() {
  if (health.stopping) return;
  health.stopping = true;
  health.ready = false;
  healthServer?.close();
  clearInterval(rankedTimer);
  clearInterval(commandLimitTimer);
  clearInterval(metricsTimer);
  telemetry.flush();
  client.destroy();
  await pool.end();
}
process.once("SIGINT", () => {
  void shutdown();
});
process.once("SIGTERM", () => {
  void shutdown();
});
await client.login(process.env.DISCORD_BOT_TOKEN);
