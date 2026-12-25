export const MAX_LEVEL = 100000;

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
  if (xp >= levelStart(MAX_LEVEL))
    return { level: MAX_LEVEL, progress: 0n, required: 0n };
  let low = 1,
    high = MAX_LEVEL;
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

// A deterministic quadratic curve: level 1 = 100, 2 = 120, 3 = 320.
// Every player at the same level receives the same maximum HP.
export function maxHpForLevel(level, base = 100) {
  if (
    !Number.isSafeInteger(level) ||
    level < 1 ||
    level > MAX_LEVEL ||
    !Number.isSafeInteger(base) ||
    base < 1
  )
    throw new RangeError("Invalid HP level or base.");
  const n = BigInt(level - 1);
  const hp = (BigInt(base) * (100n + 20n * n + 90n * n * (n - 1n))) / 100n;
  if (hp > BigInt(Number.MAX_SAFE_INTEGER))
    throw new RangeError("HP too large.");
  return Number(hp);
}
