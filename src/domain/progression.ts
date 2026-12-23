/** Prototype level curve. Change only with a versioned progression migration. */
export const XP_PER_LEVEL = 100;

export function levelForXp(xp: number): number {
  if (!Number.isSafeInteger(xp) || xp < 0) {
    throw new RangeError("XP must be a non-negative safe integer");
  }
  return 1 + Math.floor(xp / XP_PER_LEVEL);
}

export function xpWithinLevel(xp: number): number {
  levelForXp(xp);
  return xp % XP_PER_LEVEL;
}
