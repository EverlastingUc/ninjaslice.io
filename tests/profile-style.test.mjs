import test from "node:test";
import assert from "node:assert/strict";
import { validateStyle, profileColors } from "../bot/profile-style.mjs";
import { buildProfileEmbed } from "../bot/profile-embed.mjs";
import { commands } from "../bot/commands.mjs";

test("profile appearance validates choices and trims mottos", () => {
  assert.deepEqual(
    validateStyle({ title: "Shinobi", color: "gold", motto: "  Stay ready  " }),
    { title: "Shinobi", color: "gold", motto: "Stay ready" },
  );
  assert.throws(() => validateStyle({ color: "__proto__" }));
  assert.throws(() => validateStyle({ title: "Unknown" }));
  assert.throws(() => validateStyle({ motto: "a".repeat(101) }));
  assert.throws(() => validateStyle({ motto: "a\nb" }));
});
test("profile embed uses saved appearance and escapes motto formatting", () => {
  const embed = buildProfileEmbed(
    {
      village: "aquamarine",
      xp: "100",
      coins: "10",
      guide: "Aiko",
      fighter: "Kai",
      profile_color: "gold",
      profile_title: "Shinobi",
      profile_motto: "**Ready**",
    },
    { wins: 1, losses: 0, winRate: 100 },
    null,
    { name: "Ever", avatar: "https://example.com/a.png" },
  );
  assert.equal(embed.color, profileColors.gold);
  assert.match(embed.description, /Shinobi/);
  assert.ok(embed.description.includes(String.fromCharCode(92) + "*"));
});
test("help, rating and customization are registered", () => {
  for (const name of ["help", "rating", "customize", "profile"])
    assert.ok(commands.some((c) => c.name === name));
  assert.ok(
    commands
      .find((c) => c.name === "profile")
      .options.some((o) => o.name === "user"),
  );
});
