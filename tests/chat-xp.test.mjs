import test from "node:test";
import assert from "node:assert/strict";
import {
  CHAT_XP,
  eligibleChatMessage,
  createChatThrottle,
} from "../bot/chat-xp.mjs";
import { commands } from "../bot/commands.mjs";
test("only recent human guild messages are eligible", () => {
  const message = {
    guildId: "1",
    author: { id: "2", bot: false },
    type: 0,
    createdTimestamp: 100000,
  };
  assert.equal(eligibleChatMessage(message, 100000), true);
  assert.equal(eligibleChatMessage({ ...message, type: 19 }, 100000), true);
  for (const change of [
    { guildId: null },
    { author: { bot: true } },
    { webhookId: "3" },
    { system: true },
    { type: 7 },
    { createdTimestamp: 69000 },
    { createdTimestamp: 106000 },
  ]) {
    assert.equal(eligibleChatMessage({ ...message, ...change }, 100000), false);
  }
});
test("local throttle is scoped by guild and user", () => {
  let time = 0;
  const allow = createChatThrottle(() => time);
  assert.equal(allow("a", "b"), true);
  assert.equal(allow("a", "b"), false);
  assert.equal(allow("c", "b"), true);
  assert.equal(allow("a", "c"), true);
  time = 15000;
  assert.equal(allow("a", "b"), true);
  assert.equal(CHAT_XP.dailyAwards, 20);
});
test("chat XP command is restricted to server managers", () => {
  const command = commands.find((c) => c.name === "chatxp");
  assert.ok(command);
  assert.equal(command.default_member_permissions, "32");
  assert.deepEqual(
    command.options[0].choices.map((c) => c.value),
    ["enable", "disable", "status"],
  );
});
