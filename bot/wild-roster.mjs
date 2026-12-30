// New encounter designs. Normal species can be found in every elemental region.
const rows = [
  ["Nibblet", "normal", 48, 7, "swift", "Nibble Rush"],
  ["Bumblepuff", "normal", 54, 7, "defensive", "Puff Bounce"],
  ["Pebbit", "normal", 58, 7, "defensive", "Shell Roll"],
  ["Bristlekit", "normal", 50, 8, "aggressive", "Bristle Pounce"],
  ["Bubblefin", "water", 50, 8, "swift", "Bubble Burst"],
  ["Reefclaw", "water", 62, 8, "defensive", "Coral Clamp"],
  ["Cinderkit", "fire", 50, 9, "aggressive", "Cinder Pounce"],
  ["Ashhorn", "fire", 66, 9, "defensive", "Ash Stampede"],
  ["Mossbit", "grass", 55, 7, "defensive", "Moss Bloom"],
  ["Vinehopper", "grass", 48, 8, "swift", "Vine Spring"],
  ["Zaplet", "electric", 46, 9, "swift", "Spark Dash"],
  ["Coilbug", "electric", 60, 8, "defensive", "Coil Surge"],
  ["Frostowl", "ice", 49, 8, "swift", "Frost Wing"],
  ["Rimefox", "ice", 52, 9, "swift", "Rime Pounce"],
  ["Pebblimp", "rock", 65, 7, "defensive", "Granite Slam"],
  ["Cragoon", "rock", 62, 9, "aggressive", "Crag Charge"],
  ["Zephwing", "flying", 48, 8, "swift", "Zephyr Dive"],
  ["Gustbat", "flying", 50, 8, "swift", "Gust Spiral"],
  ["Rivetling", "steel", 62, 7, "defensive", "Rivet Bash"],
  ["Ironmutt", "steel", 60, 9, "aggressive", "Iron Fang"],
];
const homes = {
  water: "aquamarine",
  fire: "flamecrest",
  grass: "verdantia",
  electric: "voltaris",
  ice: "frostheim",
  rock: "stonehaven",
  flying: "cloudspire",
  steel: "ironhold",
};
export const wildRoster = Object.freeze(
  rows.map(([name, type, baseHp, baseHit, pattern, signature]) => ({
    id: name.toLowerCase(),
    name,
    type,
    village: homes[type] ?? null,
    tier: "Scout",
    pattern,
    baseHp,
    baseHit,
    signature: { name: signature, bonus: 4 },
    bio: name + " is a wild " + type + " creature.",
  })),
);
export function wildPool(village, roster = wildRoster) {
  return roster.filter(
    (e) => e.tier === "Scout" && (e.type === "normal" || e.village === village),
  );
}
export function pickWild(village, roll = Math.random, roster = wildRoster) {
  const pool = wildPool(village, roster);
  const normal = pool.filter((e) => e.type === "normal");
  const local = pool.filter((e) => e.type !== "normal");
  const choices =
    normal.length && (!local.length || roll() < 0.6) ? normal : local;
  return choices.length
    ? choices[Math.min(choices.length - 1, Math.floor(roll() * choices.length))]
    : null;
}
