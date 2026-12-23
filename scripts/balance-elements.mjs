import { newBattle, resolveTurn } from "../bot/game.mjs";
import { enableMoves, movesFor, moveCooldown } from "../bot/moves.mjs";

const elements = ["water", "fire", "electric", "grass"];
const repetitions = 200;
let seed = 1729;
function roll() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * 11);
}
function choose(state) {
  const actor = state.turn,
    target = 1 - actor;
  const choices = movesFor(state.elements[actor]);
  const ready = (m) =>
    state.energy[actor] >= m.cost && !moveCooldown(state, actor, m.id);
  const finish = choices.find((m) => m.effect === "finish");
  const mark =
    finish.mark === "burn"
      ? state.effects?.burn[target]
      : state.moveState.marks[target][finish.mark];
  if (mark && ready(finish)) return finish.id;
  const primary = choices[0];
  if (ready(primary)) return primary.id;
  const utility = choices.find(
    (m) => m.effect === "heal" || m.effect === "shield",
  );
  if (
    utility &&
    ready(utility) &&
    state.hp[actor] <= 65 &&
    !state.effects?.shield[actor]
  )
    return utility.id;
  const heavy = choices.find((m) => m.effect === "hit");
  if (heavy && ready(heavy)) return heavy.id;
  return state.energy[actor] < 8 ? "focus" : "attack";
}
function fight(first, second) {
  let state = enableMoves({ ...newBattle("duel"), elements: [first, second] });
  for (let turn = 0; turn < 100; turn++) {
    state = resolveTurn(state, choose(state), roll);
    if (state.hp[0] === 0) return second;
    if (state.hp[1] === 0) return first;
  }
  return null;
}
for (let a = 0; a < elements.length; a++) {
  for (let b = a + 1; b < elements.length; b++) {
    const first = elements[a],
      second = elements[b];
    const results = { [first]: 0, [second]: 0, draw: 0 };
    for (let i = 0; i < repetitions; i++) {
      for (const winner of [fight(first, second), fight(second, first)])
        results[winner ?? "draw"]++;
    }
    console.log(first + " vs " + second, results);
  }
}
