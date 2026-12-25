// Level L begins at 50 * L * (L - 1) lifetime XP.
// Advancing from L to L+1 costs 100 * L XP.
export function levelStart(level) {
  if (!Number.isSafeInteger(level) || level < 1)
    throw new RangeError("Invalid level.");
  const l = BigInt(level);
  return 50n * l * (l - 1n);
}
export function levelInfo(value) {
  if (
    (typeof value === "number" &&
      (!Number.isSafeInteger(value) || value < 0)) ||
    !["number", "string", "bigint"].includes(typeof value) ||
    (typeof value === "string" && !/^\d+$/.test(value))
  )
    throw new RangeError("Invalid XP.");
  const xp = BigInt(value);
  if (xp < 0n) throw new RangeError("Invalid XP.");
  let low = 1,
    high = 2;
  while (levelStart(high) <= xp) {
    low = high;
    high *= 2;
    if (!Number.isSafeInteger(high)) throw new RangeError("XP too large.");
  }
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    if (levelStart(mid) <= xp) low = mid;
    else high = mid;
  }
  return {
    level: low,
    progress: xp - levelStart(low),
    required: 100n * BigInt(low),
  };
}

// Each level adds 10% of the mode's base HP. Battle snapshots retain this
// maximum so a level-up during a fight cannot change its outcome.
export function maxHpForLevel(level, base = 100) {
  if (
    !Number.isSafeInteger(level) ||
    level < 1 ||
    !Number.isSafeInteger(base) ||
    base < 1
  )
    throw new RangeError("Invalid HP level or base.");
  const hp = BigInt(base) + (BigInt(base) * BigInt(level - 1)) / 10n;
  if (hp > BigInt(Number.MAX_SAFE_INTEGER))
    throw new RangeError("HP too large.");
  return Number(hp);
}
