export const moves = Object.freeze([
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
]);
export function movesFor(element) {
  return moves.filter((move) => move.element === element);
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
  state.moveVersion = 1;
  state.moveState = { turns: [0, 0], readyAt: [{}, {}], marks: [{}, {}] };
  return state;
}
export function selectMove(state, actor, action) {
  if (action === "skill") return movesFor(state.elements?.[actor])[0] ?? null;
  const move = moveById(action);
  if (!move || move.element !== state.elements?.[actor])
    throw new Error("Invalid elemental move.");
  return move;
}
export function validateMove(state, actor, move) {
  if (!move) throw new Error("Invalid elemental move.");
  if (state.energy[actor] < move.cost)
    throw new Error("Not enough energy. Use Focus.");
  if (moveCooldown(state, actor, move.id) > 0)
    throw new Error("This move is on cooldown.");
}
export function finishMoveTurn(state, actor, move) {
  const timing = state.moveState;
  if (move)
    timing.readyAt[actor][move.id] = timing.turns[actor] + move.cooldown + 1;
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
          : ["wet", "burn", "charged", "thorn"].includes(move.effect)
            ? "apply " + move.effect
            : "direct hit";
  return (
    move.name +
    " · " +
    move.cost +
    " energy · cooldown " +
    move.cooldown +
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
