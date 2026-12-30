import { wildRoster } from "./wild-roster.mjs";
const existingEnemies = [
  {
    id: "ember_moth",
    name: "Ember Moth",
    village: "flamecrest",
    tier: "Scout",
    pattern: "steady",
    bio: "A small creature of the warm ash fields.",
  },
  {
    id: "fern_sprite",
    name: "Fern Sprite",
    village: "verdantia",
    tier: "Scout",
    pattern: "steady",
    bio: "A woodland spirit guarding young ferns.",
  },
  {
    id: "mist_wolf",
    name: "Mist Wolf",
    village: "aquamarine",
    tier: "Scout",
    pattern: "steady",
    bio: "A wary hunter of the canal banks.",
  },
  {
    id: "cinder_scout",
    name: "Cinder Scout",
    village: "flamecrest",
    tier: "Veteran",
    pattern: "aggressive",
    bio: "A patrol fighter trained in direct attacks.",
  },
  {
    id: "storm_mote",
    name: "Storm Mote",
    village: "voltaris",
    tier: "Scout",
    pattern: "swift",
    bio: "A restless spirit from the storm towers.",
  },
  {
    id: "briar_prowler",
    name: "Briar Prowler",
    village: "verdantia",
    tier: "Veteran",
    pattern: "defensive",
    bio: "A forest guardian that braces between strikes.",
  },
];
// Each row defines a species, home village, tier, behaviour, base HP, base hit,
// and the charged signature attack. Values are initial balance settings.
const species = [
  ["Tidefin Drake", "aquamarine", "Scout", "swift", 52, 8, "Riptide Rend", 4],
  [
    "Pearlback Turtle",
    "aquamarine",
    "Veteran",
    "defensive",
    72,
    9,
    "Pearl Bastion Crash",
    5,
  ],
  [
    "Ashwing Raptor",
    "flamecrest",
    "Scout",
    "aggressive",
    54,
    10,
    "Ashwing Burst",
    5,
  ],
  [
    "Magma Hornbeast",
    "flamecrest",
    "Veteran",
    "aggressive",
    76,
    11,
    "Magma Horn Break",
    7,
  ],
  ["Mossfang Lynx", "verdantia", "Scout", "swift", 50, 9, "Mossfang Pounce", 5],
  [
    "Rootshell Tortoise",
    "verdantia",
    "Veteran",
    "defensive",
    78,
    8,
    "Rootshell Crush",
    6,
  ],
  ["Volt Hare", "voltaris", "Scout", "swift", 48, 9, "Volt Dash", 5],
  [
    "Thunderback Mantis",
    "voltaris",
    "Veteran",
    "aggressive",
    66,
    11,
    "Thunder Scythe",
    7,
  ],
  ["Rime Fox", "frostheim", "Scout", "swift", 51, 8, "Rime Spiral", 4],
  [
    "Glacier Horn Ram",
    "frostheim",
    "Veteran",
    "defensive",
    76,
    10,
    "Glacier Stampede",
    6,
  ],
  [
    "Slate Burrower",
    "stonehaven",
    "Scout",
    "defensive",
    62,
    7,
    "Slate Quake",
    4,
  ],
  [
    "Granite Tusker",
    "stonehaven",
    "Veteran",
    "aggressive",
    80,
    10,
    "Granite Charge",
    6,
  ],
  ["Cloudswift Kite", "cloudspire", "Scout", "swift", 48, 8, "Cloud Cutter", 5],
  [
    "Galecrest Griffin",
    "cloudspire",
    "Veteran",
    "aggressive",
    68,
    10,
    "Galecrest Dive",
    7,
  ],
  [
    "Ironclad Beetle",
    "ironhold",
    "Scout",
    "defensive",
    64,
    7,
    "Ironplate Slam",
    4,
  ],
  [
    "Alloyfang Basilisk",
    "ironhold",
    "Veteran",
    "aggressive",
    74,
    11,
    "Alloyfang Rend",
    7,
  ],
];
export const enemies = Object.freeze([
  ...wildRoster,
  ...existingEnemies.map((e) => ({ ...e, baseHp: 60, baseHit: 8 })),
  ...species.map(
    ([name, village, tier, pattern, baseHp, baseHit, signature, bonus]) => ({
      id: name.toLowerCase().replaceAll(" ", "_"),
      name,
      village,
      tier,
      pattern,
      baseHp,
      baseHit,
      signature: { name: signature, bonus },
      bio: name + " inhabits the wild routes of " + village + ".",
    }),
  ),
]);
export const companions = {
  guides: {
    Aiko: "A calm guide who studies waterways.",
    Mira: "A field strategist from the volcanic routes.",
    Sora: "A traveler who maps distant forests.",
  },
  fighters: {
    Ren: "A disciplined sword trainee.",
    Kai: "A quick-footed tournament hopeful.",
    Hayato: "A patient defender of village routes.",
  },
};
export function encounter(id) {
  return enemies.find((e) => e.id === id) ?? null;
}
export function enemyDamage(state, roll) {
  const pattern = state.enemyPattern ?? "steady";
  const turn = state.version;
  const base = (state.enemyBaseHit ?? 8) + Math.floor(roll() / 2);
  if (pattern === "aggressive" && turn % 3 === 0) return base + 2;
  if (pattern === "swift" && turn % 2 === 0) return base + 1;
  if (pattern === "defensive" && turn % 3 === 0) return Math.max(1, base - 2);
  return base;
}
