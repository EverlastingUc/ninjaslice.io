export const enemies = Object.freeze([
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
  const base = 8 + Math.floor(roll() / 2);
  if (pattern === "aggressive" && turn % 3 === 0) return base + 2;
  if (pattern === "swift" && turn % 2 === 0) return base + 1;
  if (pattern === "defensive" && turn % 3 === 0) return Math.max(1, base - 2);
  return base;
}
