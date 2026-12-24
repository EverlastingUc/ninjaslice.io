import { newBattle, resolveTurn } from "../bot/game.mjs";
import { enableMoves, movesFor, moveCooldown } from "../bot/moves.mjs";
import { allRegions } from "../bot/world-data.mjs";
const args = process.argv.slice(2);
const runs = Number(args[0] ?? 25);
if (!Number.isSafeInteger(runs) || runs < 1 || runs > 1000)
  throw new Error("Pass a run count between 1 and 1000.");
let seed = Number(args[1] ?? 1729) >>> 0;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const roll = () => Math.floor(random() * 11);
const evade = () => Math.floor(random() * 100);
function choose(s) {
  const a = s.turn,
    target = 1 - a;
  const choices = movesFor(s.elements[a], 4, s.levels[a]);
  const available = choices.filter(
    (m) => m.cost <= s.energy[a] && !moveCooldown(s, a, m.id),
  );
  const finish = available.find(
    (m) => m.effect === "finish" && s.moveState.marks[target][m.mark],
  );
  if (finish) return finish.id;
  const fang = available.find((m) => m.id.endsWith("_ritual_fang"));
  if (fang && !Object.keys(s.moveState.marks[target]).length) return fang.id;
  const hit = available
    .filter((m) => m.effect !== "finish")
    .sort((x, y) => y.damage - x.damage)[0];
  if (hit) return hit.id;
  return s.energy[a] < 10 ? "focus" : "attack";
}
export function simulate(first, second, level = 15) {
  let s = enableMoves({
    ...newBattle("duel"),
    levels: [level, level],
    elements: [first, second],
  });
  for (let i = 0; i < 200; i++) {
    s = resolveTurn(s, choose(s), roll, evade);
    if (!s.hp[0] || !s.hp[1])
      return { winner: s.hp[0] ? first : second, turns: i + 1 };
  }
  return { winner: null, turns: 200 };
}
const elements = Object.keys(allRegions);
const results = [];
for (let i = 0; i < elements.length; i++)
  for (let j = i + 1; j < elements.length; j++) {
    const a = elements[i],
      b = elements[j];
    const row = { a, b, aWins: 0, bWins: 0, draws: 0, turns: 0 };
    for (let n = 0; n < runs; n++)
      for (const [first, second] of [
        [a, b],
        [b, a],
      ]) {
        const result = simulate(first, second);
        if (result.winner === a) row.aWins++;
        else if (result.winner === b) row.bWins++;
        else row.draws++;
        row.turns += result.turns;
      }
    row.averageTurns = Math.round((row.turns / (2 * runs)) * 10) / 10;
    delete row.turns;
    results.push(row);
  }
console.log(JSON.stringify({ runsPerSide: runs, level: 15, results }, null, 2));
