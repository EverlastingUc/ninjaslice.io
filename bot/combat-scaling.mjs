import { maxHpForLevel } from "./progression.mjs";
// Match the quadratic HP curve above the early-game baseline.
export function combatScale(level = 1) {
  return level <= 3 ? 1 : maxHpForLevel(level) / maxHpForLevel(3);
}
export function scaledDamage(damage, level = 1, multiplier = 1) {
  return Math.max(0, Math.round(damage * combatScale(level) * multiplier));
}
