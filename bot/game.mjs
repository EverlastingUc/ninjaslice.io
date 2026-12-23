import { randomInt } from "node:crypto";
export const villages = [
  { id: "aquamarine", name: "Aquamarine", element: "Water" },
  { id: "flamecrest", name: "Flamecrest", element: "Fire" },
  { id: "voltaris", name: "Voltaris", element: "Electric" },
  { id: "verdantia", name: "Verdantia", element: "Grass" },
];
export const guides = ["Aiko", "Mira", "Sora"];
export const fighters = ["Ren", "Kai", "Hayato"];
export const rewardTypes = ["daily", "weekly", "monthly", "yearly"];
export function validSetup(village, guide, fighter) {
  return (
    villages.some((v) => v.id === village) &&
    guides.includes(guide) &&
    fighters.includes(fighter)
  );
}
export function rewardPeriod(type, date = new Date()) {
  const d = new Date(date);
  if (!rewardTypes.includes(type) || !Number.isFinite(d.getTime()))
    throw new Error("Invalid reward period");
  if (type === "yearly") return d.toISOString().slice(0, 4);
  if (type === "monthly") return d.toISOString().slice(0, 7);
  if (type === "weekly") {
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  }
  return d.toISOString().slice(0, 10);
}
export function level(xp) {
  if (!Number.isSafeInteger(xp) || xp < 0) throw new Error("Invalid XP");
  return 1 + Math.floor(xp / 100);
}
export function newBattle(kind, enemy = "Mist Wolf") {
  if (!["wild", "duel"].includes(kind)) throw new Error("Invalid battle");
  return {
    kind,
    enemy,
    hp: [100, kind === "wild" ? 60 : 100],
    energy: [30, 30],
    guards: [false, false],
    turn: 0,
    version: 0,
    log: "Battle started.",
  };
}
export function resolveTurn(state, action, roll = () => randomInt(0, 11)) {
  if (
    !["attack", "skill", "guard", "focus"].includes(action) ||
    ![0, 1].includes(state.turn) ||
    state.hp.some((h) => h <= 0)
  )
    throw new Error("Invalid action");
  const next = structuredClone(state);
  const actor = next.turn,
    target = 1 - actor;
  if (action === "attack" || action === "skill") {
    if (action === "skill" && next.energy[actor] < 10)
      throw new Error("Not enough energy. Use Focus.");
    if (action === "skill") next.energy[actor] -= 10;
    let damage = 12 + roll() + (action === "skill" ? 8 : 0);
    if (next.guards[target]) {
      damage = Math.ceil(damage * 0.4);
      next.guards[target] = false;
    }
    next.hp[target] = Math.max(0, next.hp[target] - damage);
    const move =
      action === "skill" ? (next.skills?.[actor] ?? "Skill") : "Attack";
    next.log = move + " dealt " + damage + " damage.";
  } else if (action === "guard") {
    next.guards[actor] = true;
    next.log = "Guard reduces the next incoming hit.";
  } else {
    next.energy[actor] = Math.min(30, next.energy[actor] + 10);
    next.log = "Focus restored energy.";
  }
  if (next.kind === "wild" && next.hp[target] > 0) {
    let damage = 8 + Math.floor(roll() / 2);
    if (next.guards[actor]) {
      damage = Math.ceil(damage * 0.4);
      next.guards[actor] = false;
    }
    next.hp[actor] = Math.max(0, next.hp[actor] - damage);
    next.log += " Enemy dealt " + damage + " damage.";
  }
  next.version++;
  if (next.hp[target] > 0 && next.hp[actor] > 0 && next.kind === "duel")
    next.turn = target;
  return next;
}

export function resolveItem(state, itemId, roll = () => randomInt(0, 11)) {
  if (state.kind !== "wild" || state.turn !== 0 || state.hp.some((h) => h <= 0))
    throw new Error("Items can only be used in an active wild battle.");
  const next = structuredClone(state);
  if (itemId === "field_tonic") {
    if (next.hp[0] >= 100) throw new Error("HP is already full.");
    next.hp[0] = Math.min(100, next.hp[0] + 20);
    next.log = "Used Field Tonic.";
  } else if (itemId === "focus_draught") {
    if (next.energy[0] >= 30) throw new Error("Energy is already full.");
    next.energy[0] = Math.min(30, next.energy[0] + 10);
    next.log = "Used Focus Draught.";
  } else throw new Error("This item cannot be used.");
  let damage = 8 + Math.floor(roll() / 2);
  if (next.guards[0]) {
    damage = Math.ceil(damage * 0.4);
    next.guards[0] = false;
  }
  next.hp[0] = Math.max(0, next.hp[0] - damage);
  next.log += " Enemy dealt " + damage + " damage.";
  next.version++;
  return next;
}
