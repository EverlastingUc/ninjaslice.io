import { newBattle, resolveTurn } from "../bot/game.mjs";

const elements = ["water", "fire", "electric", "grass"];
const repetitions = 200;
let seed = 1729;
function roll() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * 11);
}
function fight(first, second) {
  let state = { ...newBattle("duel"), elements: [first, second] };
  for (let turn = 0; turn < 100; turn++) {
    const action = state.energy[state.turn] >= 10 ? "skill" : "attack";
    state = resolveTurn(state, action, roll);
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
