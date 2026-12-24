export const RAID_HP = 100000;
export const RAID_CAPACITY = 50;
export const RAID_ACTION_DELAY_MS = 3000;
export const RAID_ACTIONS = Object.freeze([
  "strike",
  "heavy",
  "guard",
  "focus",
]);
export function raidPhase(hp) {
  if (!Number.isInteger(hp) || hp < 0 || hp > RAID_HP)
    throw new Error("Invalid raid HP.");
  return hp <= 30000 ? 3 : hp <= 70000 ? 2 : 1;
}
// Pure transition. The database serializes transitions and records each request.
export function raidTurn(raid, member, action) {
  if (!RAID_ACTIONS.includes(action) || raid.hp <= 0 || member.hp <= 0)
    throw new Error("Invalid raid action.");
  if (
    action === "heavy" &&
    (member.energy < 10 || member.actions < member.heavy_ready)
  )
    throw new Error("Heavy requires 10 energy and a ready cooldown.");
  const phase = raidPhase(raid.hp);
  const damage = Math.min(
    raid.hp,
    action === "heavy" ? 3500 : action === "strike" ? 1800 : 0,
  );
  const hp = raid.hp - damage;
  const energy =
    action === "heavy"
      ? member.energy - 10
      : action === "focus"
        ? Math.min(30, member.energy + 12)
        : member.energy;
  // The boss changes its attack pattern as the shared HP drops.
  const attack =
    (Number(raid.revision) + 1) % (5 - phase) === 0
      ? 8 + phase * 4
      : 4 + phase * 3;
  const received =
    hp === 0 ? 0 : action === "guard" ? Math.ceil(attack / 3) : attack;
  return {
    raid: { hp, phase: raidPhase(hp), revision: Number(raid.revision) + 1 },
    member: {
      hp: Math.max(0, member.hp - received),
      energy,
      damage: member.damage + damage,
      actions: member.actions + 1,
      heavy_ready: action === "heavy" ? member.actions + 3 : member.heavy_ready,
    },
    damage,
    received,
  };
}
export function raidReward(damage) {
  if (!Number.isSafeInteger(damage) || damage < 0 || damage > RAID_HP)
    throw new Error("Invalid contribution.");
  if (!damage) return { xp: 0, coins: 0 };
  return {
    xp: Math.min(150, 30 + Math.floor(damage / 1000)),
    coins: Math.min(60, 10 + Math.floor(damage / 2000)),
  };
}
