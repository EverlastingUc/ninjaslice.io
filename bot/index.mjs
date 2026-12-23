import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Client,
  Events,
  GatewayIntentBits,
  StringSelectMenuBuilder,
  MessageFlags,
  PermissionFlagsBits,
} from "discord.js";
import { createPool, createStore } from "./db.mjs";
import { commands } from "./commands.mjs";
import { createQuestStore } from "./quest-store.mjs";
import { createShopStore, shopItems } from "./shop.mjs";
import { items } from "./quests.mjs";
import {
  CHAT_XP,
  createChatXpStore,
  createChatThrottle,
  eligibleChatMessage,
} from "./chat-xp.mjs";
import { villages, guides, fighters, rewardTypes, level } from "./game.mjs";

if (!process.env.DISCORD_BOT_TOKEN)
  throw new Error("DISCORD_BOT_TOKEN is required.");
const pool = createPool();
const store = createStore(pool);
const questStore = createQuestStore(pool);
const shopStore = createShopStore(pool);
const chatXp = createChatXpStore(pool);
const throttleChat = createChatThrottle();
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});
const privateReply = { flags: MessageFlags.Ephemeral };
const noMentions = { parse: [] };
function button(label, id, style = ButtonStyle.Secondary) {
  return new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
}
function row(...buttons) {
  return new ActionRowBuilder().addComponents(...buttons);
}
function select(id, placeholder, entries) {
  return {
    content: placeholder,
    components: [
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(id)
          .setPlaceholder(placeholder)
          .addOptions(
            entries.map(([label, value, description]) => ({
              label,
              value,
              ...(description ? { description } : {}),
            })),
          ),
      ),
    ],
    allowedMentions: noMentions,
  };
}
function setupVillage(id) {
  return select(
    "ns:s:" + id + ":v",
    "Choose a permanent starting village",
    villages.map((v) => [v.name, v.id, v.element]),
  );
}
function setupGuide(id, v) {
  return select(
    "ns:s:" + id + ":g:" + v,
    "Choose your female guide",
    guides.map((g, i) => [g, String(i)]),
  );
}
function setupFighter(id, v, g) {
  return select(
    "ns:s:" + id + ":f:" + v + ":" + g,
    "Choose your male fighter",
    fighters.map((f, i) => [f, String(i)]),
  );
}
function setupConfirm(id, v, g, f) {
  const village = villages.find((x) => x.id === v);
  return {
    content:
      "Confirm " +
      village.name +
      " (" +
      village.element +
      "), guide " +
      guides[g] +
      ", fighter " +
      fighters[f] +
      ". Your starting village cannot be changed.",
    components: [
      row(
        button(
          "Confirm profile",
          "ns:s:" + id + ":c:" + v + ":" + g + ":" + f,
          ButtonStyle.Success,
        ),
      ),
    ],
    allowedMentions: noMentions,
  };
}
function battleMessage(b) {
  const s = b.state;
  const title =
    s.kind === "wild"
      ? "Wild Battle · " + s.enemy
      : "Ninja Duel · <@" + b.p1 + "> vs <@" + b.p2 + ">";
  const content =
    title +
    "\nHP: " +
    s.hp[0] +
    " / " +
    s.hp[1] +
    " · Energy: " +
    s.energy[0] +
    " / " +
    s.energy[1] +
    "\n" +
    s.log +
    (b.status === "complete"
      ? "\nBattle complete."
      : s.kind === "duel"
        ? "\nTurn: <@" + (s.turn === 0 ? b.p1 : b.p2) + ">"
        : "");
  const components =
    b.status === "complete"
      ? []
      : [
          row(
            ...["attack", "skill", "guard", "focus"].map((action) =>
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
  return { content, components, allowedMentions: noMentions };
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
  "Create a NinjaSlice profile with /start first.",
  "Choose another player.",
  "A player already has an active or pending battle.",
  "This invitation is unavailable.",
  "This battle is unavailable.",
  "It is not your turn or this button is stale.",
  "Not enough energy. Use Focus.",
  "Invalid action.",
  "Invalid starter selection.",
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
]);
function safeError(e) {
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
client.once(Events.ClientReady, (c) =>
  console.log("NinjaSlice connected as " + c.user.tag),
);
client.on(Events.InteractionCreate, async (i) => {
  if (!i.isChatInputCommand() && !i.isButton() && !i.isStringSelectMenu())
    return;
  if (!i.isChatInputCommand() && !i.customId.startsWith("ns:")) return;
  try {
    if (i.isChatInputCommand()) {
      const name = i.commandName,
        id = i.user.id;
      await i.deferReply(name === "battle" ? {} : privateReply);
      if (name === "shop") {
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
            ? list.map((item) => item.name + " × " + item.quantity).join("\n")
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
        await i.editReply({
          content:
            "NinjaSlice commands\n" +
            commands
              .map((c) => "/" + c.name + " — " + c.description)
              .join("\n"),
          allowedMentions: noMentions,
        });
      } else if (name === "village") {
        await i.editReply(
          villages.map((v) => v.name + " · " + v.element).join("\n") +
            "\nChoose once with /start.",
        );
      } else if (name === "rewards") {
        await i.editReply(
          "Claim /daily, /weekly, /monthly or /yearly. Resets use UTC calendar periods; weeks start Monday.",
        );
      } else if (name === "start") {
        const p = await store.profile(id);
        await i.editReply(
          p ? "Your profile already exists. Use /profile." : setupVillage(id),
        );
      } else if (name === "profile") {
        const p = await store.profile(id);
        await i.editReply(
          p
            ? "NinjaSlice Profile\nVillage: " +
                p.village +
                "\nGuide: " +
                p.guide +
                " · Fighter: " +
                p.fighter +
                "\nLevel: " +
                level(Number(p.xp)) +
                " · XP: " +
                p.xp +
                " · Coins: " +
                p.coins +
                " · Wins: " +
                p.wins
            : "Use /start to create a profile.",
        );
      } else if (rewardTypes.includes(name)) {
        const reward = await store.claim(id, name);
        await i.editReply(
          reward
            ? "Claimed " +
                reward.xp +
                " XP and " +
                reward.coins +
                " Ninja Coins."
            : "Already claimed for this UTC period.",
        );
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
    if (parts[1] === "s" && parts[2] !== i.user.id) {
      await i.reply({
        ...privateReply,
        content: "This setup belongs to another player.",
      });
      return;
    }
    await i.deferUpdate();
    if (parts[1] === "s") {
      const [, , id, step, v, g, f] = parts;
      if (step === "v" && i.isStringSelectMenu()) {
        const choice = i.values[0];
        if (!villages.some((x) => x.id === choice))
          throw new Error("Invalid starter selection.");
        await i.editReply(setupGuide(id, choice));
      } else if (
        step === "g" &&
        i.isStringSelectMenu() &&
        guides[Number(i.values[0])]
      ) {
        await i.editReply(setupFighter(id, v, i.values[0]));
      } else if (
        step === "f" &&
        i.isStringSelectMenu() &&
        fighters[Number(i.values[0])]
      ) {
        await i.editReply(setupConfirm(id, v, g, i.values[0]));
      } else if (step === "c" && i.isButton()) {
        const p = await store.setup(
          id,
          v,
          guides[Number(g)],
          fighters[Number(f)],
        );
        await i.editReply({
          content: p
            ? "Profile created. Use /profile or /wild."
            : "Profile already exists.",
          components: [],
        });
      }
    } else if (parts[1] === "d" && i.isButton()) {
      const b = await store.respond(parts[2], i.user.id, parts[3] === "yes");
      await i.editReply(
        b.status === "active"
          ? battleMessage(b)
          : {
              content: "Duel declined.",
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
    const content = safeError(e);
    if (i.deferred || i.replied)
      await i.followUp({ ...privateReply, content }).catch(() => {});
    else await i.reply({ ...privateReply, content }).catch(() => {});
  }
});
async function shutdown() {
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
