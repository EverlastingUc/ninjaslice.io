/** Level L starts at 50 * L * (L - 1) lifetime XP. */
export function levelForXp(xp: number): number {
  if (!Number.isSafeInteger(xp) || xp < 0) {
    throw new RangeError("XP must be a non-negative safe integer");
  }
  const total = BigInt(xp);
  let low = 1,
    high = 2;
  const start = (level: number) => 50n * BigInt(level) * (BigInt(level) - 1n);
  while (start(high) <= total) high *= 2;
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    if (start(mid) <= total) low = mid;
    else high = mid;
  }
  return low;
}
export function xpWithinLevel(xp: number): number {
  const level = levelForXp(xp);
  return Number(BigInt(xp) - 50n * BigInt(level) * (BigInt(level) - 1n));
}
export function xpForNextLevel(xp: number): number {
  return 100 * levelForXp(xp);
}
