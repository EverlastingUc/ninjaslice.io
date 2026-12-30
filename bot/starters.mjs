import { levelInfo } from "./progression.mjs";

// Keep existing database IDs stable. Display names and evolution stages are independent.
export const starterLines = Object.freeze({
  aquamarine: {
    id: "tidefin_drake",
    element: "water",
    stages: ["Tidali", "Aquarion", "Tidalisk"],
  },
  flamecrest: {
    id: "ashwing_raptor",
    element: "fire",
    stages: ["Pyroo", "Emberlynx", "Pyrolynx"],
  },
  verdantia: {
    id: "mossfang_lynx",
    element: "grass",
    stages: ["Verdili", "Mossclaw", "Verdanox"],
  },
  voltaris: {
    id: "volt_hare",
    element: "electric",
    stages: ["Volti", "Sparkhorn", "Voltaris"],
  },
});
export const evolutionLevels = Object.freeze([1, 16, 36, 100]);
export function starterForVillage(village) {
  return Object.hasOwn(starterLines, village) ? starterLines[village] : null;
}
export function starterProgress(player) {
  const line = starterForVillage(player.village);
  if (!line) return null;
  const level = levelInfo(player.xp ?? 0).level;
  const stage =
    level >= evolutionLevels[2] ? 2 : level >= evolutionLevels[1] ? 1 : 0;
  const canTransform = level >= evolutionLevels[3];
  const transformed = canTransform && Boolean(player.starter_transformed);
  return {
    ...line,
    level,
    stage: stage + 1,
    canTransform,
    transformed,
    name: transformed ? "Monster " + line.stages[2] : line.stages[stage],
    nextLevel:
      stage < 2
        ? evolutionLevels[stage + 1]
        : canTransform
          ? null
          : evolutionLevels[3],
    image:
      line.element +
      "_" +
      (transformed ? "monster" : "stage_" + (stage + 1)) +
      ".png",
  };
}
export function starterMultiplier(player) {
  return starterProgress(player)?.transformed ? 1.1 : 1;
}
