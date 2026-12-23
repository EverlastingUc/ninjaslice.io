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
export const ELEMENT_RULES = Object.freeze({
  shield: 4,
  burnDamage: 3,
  burnTurns: 2,
  charge: 4,
  heal: 5,
});
export const ELEMENT_EFFECTS = Object.freeze({
  water: "Skill grants a 4-point shield for the next hit.",
  fire: "Skill burns the target for 3 HP at the start of its next two turns.",
  electric: "Skill charges the next hit for 4 bonus damage.",
  grass: "Skill restores up to 5 HP.",
});

function prepareEffects(s) {
  s.effects ??= { shield: [0, 0], burn: [0, 0], charge: [false, false] };
}
function burnTick(s, actor) {
  if (!s.effects.burn[actor]) return "";
  s.effects.burn[actor]--;
  s.hp[actor] = Math.max(0, s.hp[actor] - ELEMENT_RULES.burnDamage);
  return " Burn dealt " + ELEMENT_RULES.burnDamage + " damage.";
}
function receiveHit(s, target, damage) {
  if (s.guards[target]) {
    damage = Math.ceil(damage * 0.4);
    s.guards[target] = false;
  }
  if (s.effects.shield[target]) {
    damage = Math.max(0, damage - s.effects.shield[target]);
    s.effects.shield[target] = 0;
  }
  s.hp[target] = Math.max(0, s.hp[target] - damage);
  return damage;
}
function wildRetaliation(s, roll) {
  if (s.hp[1] <= 0) return "";
  const burn = burnTick(s, 1);
  if (s.hp[1] <= 0) return " Enemy defeated by burn.";
  const damage = receiveHit(s, 0, 8 + Math.floor(roll() / 2));
  return burn + " Enemy dealt " + damage + " damage.";
}
export function resolveTurn(state, action, roll = () => randomInt(0, 11)) {
  if (
    !["attack", "skill", "guard", "focus"].includes(action) ||
    ![0, 1].includes(state.turn) ||
    state.hp.some((h) => h <= 0)
  )
    throw new Error("Invalid action");
  const next = structuredClone(state);
  prepareEffects(next);
  const actor = next.turn,
    target = 1 - actor;
  if (action === "skill" && next.energy[actor] < 10)
    throw new Error("Not enough energy. Use Focus.");
  const burn = burnTick(next, actor);
  if (next.hp[actor] <= 0) {
    next.log = "Burn defeated the player.";
    next.version++;
    return next;
  }
  if (action === "attack" || action === "skill") {
    if (action === "skill") next.energy[actor] -= 10;
    let damage = 12 + roll() + (action === "skill" ? 8 : 0);
    if (next.effects.charge[actor]) {
      damage += ELEMENT_RULES.charge;
      next.effects.charge[actor] = false;
    }
    damage = receiveHit(next, target, damage);
    const move =
      action === "skill" ? (next.skills?.[actor] ?? "Skill") : "Attack";
    next.log = move + " dealt " + damage + " damage.";
    if (action === "skill") {
      const element = next.elements?.[actor];
      if (element === "water") {
        next.effects.shield[actor] = ELEMENT_RULES.shield;
        next.log += " Shield: " + ELEMENT_RULES.shield + ".";
      } else if (element === "fire" && next.hp[target] > 0) {
        next.effects.burn[target] = ELEMENT_RULES.burnTurns;
        next.log += " Burn applied.";
      } else if (element === "electric") {
        next.effects.charge[actor] = true;
        next.log += " Charged.";
      } else if (element === "grass") {
        const healed = Math.min(ELEMENT_RULES.heal, 100 - next.hp[actor]);
        next.hp[actor] += healed;
        next.log += " Restored " + healed + " HP.";
      }
    }
  } else if (action === "guard") {
    next.guards[actor] = true;
    next.log = "Guard reduces the next incoming hit.";
  } else {
    next.energy[actor] = Math.min(30, next.energy[actor] + 10);
    next.log = "Focus restored energy.";
  }
  next.log = burn.trimStart() + (burn ? " " : "") + next.log;
  if (next.kind === "wild") next.log += wildRetaliation(next, roll);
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
  prepareEffects(next);
  next.log += wildRetaliation(next, roll);
  next.version++;
  return next;
}
