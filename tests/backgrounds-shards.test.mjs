import test from "node:test";
import assert from "node:assert/strict";
import { profileBackgrounds } from "../bot/profile-backgrounds.mjs";
import { validateStyle } from "../bot/profile-style.mjs";
import { renderProfileCard } from "../bot/battle-art.mjs";
import { movesFor } from "../bot/moves.mjs";
import { trials } from "../bot/elements.mjs";

test("eight background choices and elemental move sets are available", () => {
  assert.equal(profileBackgrounds.length, 8);
  assert.equal(trials.length, 8);
  for (const bg of profileBackgrounds) {
    assert.equal(movesFor(bg.id, 3, 15).length, 5);
    assert.equal(validateStyle({ background: bg.id }).background, bg.id);
  }
  assert.throws(() => validateStyle({ background: "../../secret" }));
});
test("profile scene changes with selected background", () => {
  const player = {
    village: "aquamarine",
    xp: "300",
    coins: "20",
    fighter: "Ren",
    guide: "Aiko",
  };
  const stats = { wins: 2, losses: 1, winRate: 67 };
  const user = { name: "Ever", element: "water" };
  const first = renderProfileCard(
    { ...player, profile_background: "water" },
    stats,
    null,
    user,
  );
  const second = renderProfileCard(
    { ...player, profile_background: "fire" },
    stats,
    null,
    user,
  );
  assert.equal(first.toString("ascii", 12, 16), "IHDR");
  assert.notDeepEqual(first, second);
});
