// Initial tuning. Only the first upgrade cost was specified by the owner.
export const MAX_ATTACK_LEVEL = 100;
export const SHARD_RARITY = "uncommon";
export function attackUpgradeCost(level) {
  if (!Number.isInteger(level) || level < 1 || level >= MAX_ATTACK_LEVEL)
    return null;
  return 250 * level * level;
}
export function attackDamage(base, level = 1) {
  if (!Number.isInteger(level) || level < 1 || level > MAX_ATTACK_LEVEL)
    throw new RangeError("Invalid attack level.");
  return base <= 0 ? base : Math.round(base * (1 + (level - 1) * 0.02));
}
