// Elemental move sets share the same progression and combat rules.
const additionalSets = {
  ice: [
    "Frost Fang",
    "Crystal Veil",
    "Glacier Pulse",
    "Frozen Dominion",
    "Frost Step",
    "frost",
  ],
  rock: [
    "Stone Fang",
    "Stone Guard",
    "Fault Strike",
    "Mountain Break",
    "Ground Bind",
    "stone",
  ],
  flying: [
    "Wind Fang",
    "Gale Veil",
    "Sky Cutter",
    "Tempest Crown",
    "Wind Step",
    "wind",
  ],
  steel: [
    "Steel Fang",
    "Iron Guard",
    "Metal Strike",
    "Titan Rend",
    "Iron Step",
    "steel",
  ],
};
const extraMoves = Object.entries(additionalSets).flatMap(
  ([element, [fang, guard, heavy, finish, step, mark]]) => [
    {
      id: element + "_fang",
      name: fang,
      element,
      damage: 17,
      cost: 8,
      cooldown: 2,
      effect: mark,
    },
    {
      id: element + "_guard",
      name: guard,
      element,
      damage: 0,
      cost: 8,
      cooldown: 3,
      effect: "shield",
      amount: 10,
    },
    {
      id: element + "_heavy",
      name: heavy,
      element,
      damage: 21,
      cost: 8,
      cooldown: 4,
      effect: "hit",
      slows: true,
    },
    {
      id: element + "_finish",
      name: finish,
      element,
      damage: 28,
      cost: 15,
      cooldown: 5,
      effect: "finish",
      mark,
    },
    {
      id: element + "_step",
      name: step,
      element,
      damage: 0,
      cost: 8,
      cooldown: 3,
      effect:
        element === "rock" ? "slow" : element === "ice" ? "evade" : "speed",
      minVersion: 2,
    },
  ],
);
import { enableOrder } from "./turn-order.mjs";
const themed = {
  water: ["Water", "Water Gun", "Aqua Slash", "Tide Rush", "wet"],
  fire: ["Fire", "Flame Spark", "Ember Slash", "Blaze Rush", "burn"],
  grass: ["Grass", "Leaf Shot", "Vine Lash", "Root Strike", "thorn"],
  electric: ["Electric", "Spark Shot", "Volt Slash", "Thunder Rush", "charged"],
  ice: ["Ice", "Frost Shot", "Crystal Slash", "Glacier Rush", "frost"],
  rock: ["Rock", "Stone Shot", "Rock Slash", "Boulder Rush", "stone"],
  flying: ["Flying", "Gust Shot", "Wind Slash", "Sky Rush", "wind"],
  steel: ["Steel", "Metal Shot", "Iron Slash", "Steel Rush", "steel"],
  fairy: ["Fairy", "Moon Spark", "Petal Slash", "Starlight Rush", "fairy"],
  dark: ["Dark", "Shadow Shot", "Shade Slash", "Eclipse Rush", "dark"],
  dragon: ["Dragon", "Dragon Spark", "Scale Slash", "Dragon Rush", "dragon"],
};
const themedMoves = Object.entries(themed).flatMap(
  ([element, [label, shot, slash, rush, mark]]) =>
    [
      {
        id: element + "_ritual_fang",
        name: label + " Fang",
        damage: 17,
        cost: 8,
        cooldown: 2,
        effect: mark,
        unlockLevel: 1,
      },
      {
        id: element + "_ritual_ball",
        name: label + " Ball",
        damage: 21,
        cost: 10,
        cooldown: 3,
        effect: "hit",
        unlockLevel: 3,
      },
      {
        id: element + "_ritual_beam",
        name: label + " Beam",
        damage: 28,
        cost: 15,
        cooldown: 5,
        effect: "finish",
        mark,
        unlockLevel: 15,
      },
      {
        id: element + "_ritual_shot",
        name: shot,
        damage: 12,
        cost: 4,
        cooldown: 1,
        effect: "hit",
        unlockLevel: 1,
      },
      {
        id: element + "_ritual_slash",
        name: slash,
        damage: 15,
        cost: 6,
        cooldown: 2,
        effect: "hit",
        unlockLevel: 5,
      },
      {
        id: element + "_ritual_rush",
        name: rush,
        damage: 18,
        cost: 8,
        cooldown: 3,
        effect: "hit",
        unlockLevel: 8,
      },
    ].map((move) => ({ ...move, element, minVersion: 4 })),
);

export const moves = Object.freeze([
  ...themedMoves,
  ...extraMoves,
  {
    id: "water_tidal_edge",
    name: "Tidal Edge",
    element: "water",
    damage: 17,
    cost: 8,
    cooldown: 2,
    effect: "wet",
  },
  {
    id: "water_mist_guard",
    name: "Mist Guard",
    element: "water",
    damage: 0,
    cost: 8,
    cooldown: 3,
    effect: "shield",
    amount: 10,
  },
  {
    id: "water_undertow",
    name: "Undertow",
    element: "water",
    damage: 21,
    cost: 8,
    cooldown: 4,
    effect: "hit",
    slows: true,
  },
  {
    id: "water_moon_torrent",
    name: "Moon Torrent",
    element: "water",
    damage: 28,
    cost: 15,
    cooldown: 5,
    effect: "finish",
    mark: "wet",
  },
  {
    id: "fire_ember_slash",
    name: "Ember Slash",
    element: "fire",
    damage: 14,
    cost: 8,
    cooldown: 2,
    effect: "burn",
  },
  {
    id: "fire_cinder_guard",
    name: "Cinder Guard",
    element: "fire",
    damage: 0,
    cost: 8,
    cooldown: 3,
    effect: "shield",
    amount: 10,
  },
  {
    id: "fire_blazing_arc",
    name: "Blazing Arc",
    element: "fire",
    damage: 22,
    cost: 8,
    cooldown: 4,
    effect: "hit",
  },
  {
    id: "fire_solar_rend",
    name: "Solar Rend",
    element: "fire",
    damage: 24,
    cost: 15,
    cooldown: 5,
    effect: "finish",
    mark: "burn",
  },
  {
    id: "electric_arc_fang",
    name: "Arc Fang",
    element: "electric",
    damage: 17,
    cost: 8,
    cooldown: 2,
    effect: "charged",
  },
  {
    id: "electric_static_veil",
    name: "Static Veil",
    element: "electric",
    damage: 0,
    cost: 8,
    cooldown: 3,
    effect: "shield",
    amount: 10,
  },
  {
    id: "electric_thunder_pulse",
    name: "Thunder Pulse",
    element: "electric",
    damage: 21,
    cost: 8,
    cooldown: 4,
    effect: "hit",
    slows: true,
  },
  {
    id: "electric_storm_break",
    name: "Storm Break",
    element: "electric",
    damage: 28,
    cost: 15,
    cooldown: 5,
    effect: "finish",
    mark: "charged",
  },
  {
    id: "grass_thorn_edge",
    name: "Thorn Edge",
    element: "grass",
    damage: 17,
    cost: 8,
    cooldown: 2,
    effect: "thorn",
  },
  {
    id: "grass_root_guard",
    name: "Root Guard",
    element: "grass",
    damage: 0,
    cost: 8,
    cooldown: 3,
    effect: "shield",
    amount: 10,
  },
  {
    id: "grass_verdant_bloom",
    name: "Verdant Bloom",
    element: "grass",
    damage: 0,
    cost: 8,
    cooldown: 4,
    effect: "heal",
    amount: 11,
  },
  {
    id: "grass_wild_crown",
    name: "Wild Crown",
    element: "grass",
    damage: 27,
    cost: 15,
    cooldown: 5,
    effect: "finish",
    mark: "thorn",
  },
  {
    id: "water_current_step",
    name: "Current Step",
    element: "water",
    damage: 0,
    cost: 8,
    cooldown: 3,
    effect: "evade",
    minVersion: 2,
  },
  {
    id: "fire_flare_step",
    name: "Flare Step",
    element: "fire",
    damage: 0,
    cost: 8,
    cooldown: 3,
    effect: "speed",
    minVersion: 2,
  },
  {
    id: "electric_flash_step",
    name: "Flash Step",
    element: "electric",
    damage: 0,
    cost: 8,
    cooldown: 3,
    effect: "speed",
    minVersion: 2,
  },
  {
    id: "grass_briar_bind",
    name: "Briar Bind",
    element: "grass",
    damage: 19,
    cost: 8,
    cooldown: 4,
    effect: "slow",
    minVersion: 2,
  },
]);
// Each element has four core moves followed by its mobility/control move.
const unlockLevels = [1, 3, 8, 15, 5];
export function requiredLevel(move) {
  if (move.unlockLevel) return move.unlockLevel;
  const index = moves
    .filter((m) => m.element === move.element && !m.unlockLevel)
    .findIndex((m) => m.id === move.id);
  return unlockLevels[index] ?? Infinity;
}
export function movesFor(element, version = 2, level = Infinity) {
  return moves.filter(
    (move) =>
      move.element === element &&
      (version >= 4 ? Boolean(move.unlockLevel) : !move.unlockLevel) &&
      (move.minVersion ?? 1) <= version &&
      (version < 3 || requiredLevel(move) <= level),
  );
}
export function moveCooldownLength(move, version = 2) {
  return version >= 3 && move.effect === "finish" ? 8 : move.cooldown;
}
export function moveById(id) {
  return moves.find((move) => move.id === id) ?? null;
}
export function moveCooldown(state, actor, id) {
  const timing = state.moveState;
  return timing
    ? Math.max(0, (timing.readyAt[actor][id] ?? 0) - timing.turns[actor])
    : 0;
}
export function enableMoves(state) {
  state.moveVersion = 4;
  state.moveState = { turns: [0, 0], readyAt: [{}, {}], marks: [{}, {}] };
  return enableOrder(state);
}
export function selectMove(state, actor, action) {
  if (action === "skill")
    return movesFor(state.elements?.[actor], state.moveVersion)[0] ?? null;
  const move = moveById(action);
  if (
    !move ||
    (state.moveVersion >= 4 && !move.unlockLevel) ||
    move.element !== state.elements?.[actor] ||
    (move.minVersion ?? 1) > state.moveVersion ||
    (state.moveVersion >= 3 &&
      requiredLevel(move) > (state.levels?.[actor] ?? 1))
  )
    throw new Error("Invalid elemental move.");
  return move;
}
export function validateMove(state, actor, move) {
  if (!move) throw new Error("Invalid elemental move.");
  if (
    state.moveVersion >= 3 &&
    requiredLevel(move) > (state.levels?.[actor] ?? 1)
  )
    throw new Error("Move level requirement not met.");
  if (state.energy[actor] < move.cost)
    throw new Error("Not enough energy. Use Focus.");
  if (moveCooldown(state, actor, move.id) > 0)
    throw new Error("This move is on cooldown.");
}
export function finishMoveTurn(state, actor, move) {
  const timing = state.moveState;
  if (move)
    timing.readyAt[actor][move.id] =
      timing.turns[actor] + moveCooldownLength(move, state.moveVersion) + 1;
  timing.turns[actor]++;
}
export function describeMove(move) {
  const effect =
    move.effect === "shield"
      ? "shield " + move.amount
      : move.effect === "heal"
        ? "heal " + move.amount
        : move.effect === "finish"
          ? "consume " + move.mark + " for +5 damage when present"
          : move.effect === "evade"
            ? "25% chance to evade the next hit"
            : move.effect === "speed"
              ? "priority next round, or evasion in wild battles"
              : move.effect === "slow"
                ? "slow next round, or reduce the next wild hit"
                : move.slows
                  ? "direct hit and slow"
                  : [
                        "wet",
                        "burn",
                        "charged",
                        "thorn",
                        "frost",
                        "stone",
                        "wind",
                        "steel",
                      ].includes(move.effect)
                    ? "apply " + move.effect
                    : "direct hit";
  return (
    move.name +
    " · Lv " +
    requiredLevel(move) +
    " · " +
    move.cost +
    " energy · cooldown " +
    moveCooldownLength(move, 3) +
    " · " +
    (move.damage ? move.damage + " base damage · " : "") +
    effect
  );
}

export function tickMarks(state, actor) {
  if (!state.moveState) return;
  const marks = state.moveState.marks[actor];
  for (const key of Object.keys(marks)) {
    if (--marks[key] <= 0) delete marks[key];
  }
}
