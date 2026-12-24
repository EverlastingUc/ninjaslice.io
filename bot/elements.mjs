import { villages, level } from "./game.mjs";

export const trials = Object.freeze([
  {
    id: "water",
    name: "Trial of the Still Tide",
    skill: "Still Tide",
    enemy: "Tide Sentinel",
    objective: "Guard three incoming hits.",
    hp: 100,
  },
  {
    id: "fire",
    name: "Trial of the Ember Crown",
    skill: "Ember Crown",
    enemy: "Cinder Warden",
    objective: "Defeat the warden.",
    hp: 65,
  },
  {
    id: "electric",
    name: "Trial of the Storm Circuit",
    skill: "Storm Circuit",
    enemy: "Circuit Runner",
    objective: "Defeat the runner within four turns.",
    hp: 60,
  },
  {
    id: "grass",
    name: "Trial of the Rootbound Path",
    skill: "Rootbound Path",
    enemy: "Root Sentinel",
    objective: "Recover once and defeat the sentinel.",
    hp: 60,
  },
  {
    id: "ice",
    name: "Trial of the Frozen Crown",
    skill: "Frozen Crown",
    enemy: "Frost Warden",
    objective: "Defeat the warden.",
    hp: 65,
  },
  {
    id: "rock",
    name: "Trial of the Stone Gate",
    skill: "Stone Gate",
    enemy: "Stone Sentinel",
    objective: "Defeat the sentinel.",
    hp: 65,
  },
  {
    id: "flying",
    name: "Trial of the Sky Path",
    skill: "Sky Path",
    enemy: "Sky Warden",
    objective: "Defeat the warden.",
    hp: 60,
  },
  {
    id: "steel",
    name: "Trial of the Iron Crown",
    skill: "Iron Crown",
    enemy: "Iron Sentinel",
    objective: "Defeat the sentinel.",
    hp: 65,
  },
]);
export const TRIAL_LEVEL = 3;
export const ELEMENT_SHARD_COST = 10;
export const trialActions = ["attack", "skill", "guard", "focus", "recover"];
export function elementId(value) {
  return typeof value === "string" && trials.some((t) => t.id === value);
}
export function starterElement(village) {
  const v = villages.find((entry) => entry.id === village);
  if (!v) throw new Error("Invalid starter selection.");
  return v.element.toLowerCase();
}
export function eligibleTrial(player, element, unlocked) {
  if (!elementId(element)) throw new Error("Unknown element.");
  if (starterElement(player.village) === element || unlocked.includes(element))
    throw new Error("Element already unlocked.");
  if (level(player.xp) < TRIAL_LEVEL)
    throw new Error("Element trials require level 3.");
}
export function newTrial(element) {
  const t = trials.find((entry) => entry.id === element);
  if (!t) throw new Error("Unknown element.");
  return {
    element,
    hp: 100,
    enemyHp: t.hp,
    energy: 30,
    turns: 0,
    guards: 0,
    recovered: false,
    status: "active",
    log: t.objective,
  };
}
export function trialTurn(state, action) {
  if (
    !elementId(state.element) ||
    state.status !== "active" ||
    !trialActions.includes(action)
  )
    throw new Error("Invalid trial action.");
  const s = structuredClone(state);
  if (
    (action === "skill" && s.energy < 10) ||
    (action === "recover" && s.energy < 10)
  )
    throw new Error("Not enough energy. Use Focus.");
  if (action === "recover" && s.hp === 100)
    throw new Error("HP is already full.");
  s.turns++;
  if (action === "attack" || action === "skill") {
    const damage = action === "skill" ? 24 : 16;
    if (action === "skill") s.energy -= 10;
    s.enemyHp = Math.max(0, s.enemyHp - damage);
    s.log = "Dealt " + damage + " damage.";
  } else if (action === "guard") {
    s.guards++;
    s.log = "Guard prepared.";
  } else if (action === "focus") {
    s.energy = Math.min(30, s.energy + 10);
    s.log = "Energy restored.";
  } else {
    s.energy -= 10;
    s.hp = Math.min(100, s.hp + 15);
    s.recovered = true;
    s.log = "Recovered HP.";
  }
  const won =
    s.element !== "water" &&
    s.enemyHp === 0 &&
    (s.element !== "grass" || s.recovered);
  if (won) {
    s.status = "won";
    return s;
  }
  if (s.enemyHp === 0) {
    s.status = "failed";
    s.log += " Objective missed.";
    return s;
  }
  const damage = action === "guard" ? 5 : 12;
  s.hp = Math.max(0, s.hp - damage);
  s.log += " Enemy dealt " + damage + " damage.";
  if (s.hp > 0 && s.element === "water" && s.guards >= 3) {
    s.status = "won";
    return s;
  }
  if (s.hp === 0 || s.turns >= (s.element === "electric" ? 4 : 10)) {
    s.status = "failed";
    s.log += " Trial failed. Start again to retry.";
  }
  return s;
}
export async function equippedElements(c, ids) {
  const r = await c.query(
    "SELECT p.discord_id,p.village,e.element FROM ns_players p LEFT JOIN ns_equipped_elements e USING(discord_id) WHERE p.discord_id=ANY($1::text[])",
    [ids],
  );
  const map = new Map(
    r.rows.map((p) => [p.discord_id, p.element ?? starterElement(p.village)]),
  );
  return ids.map((id) => map.get(id));
}
export function skillName(element) {
  return trials.find((t) => t.id === element)?.skill ?? "Skill";
}
