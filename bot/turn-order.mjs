export const EVASION_CHANCE = 25;

export function enableOrder(state) {
  state.order = {
    round: 1,
    acted: [false, false],
    speed: [0, 0],
    evasion: [false, false],
    slowGuard: [false, false],
  };
  return state;
}
export function changeSpeed(state, actor, amount) {
  if (state.kind === "wild") {
    if (amount > 0) state.order.evasion[actor] = true;
    else state.order.slowGuard[actor] = true;
    return;
  }
  state.order.speed[actor] = Math.max(
    -1,
    Math.min(1, state.order.speed[actor] + amount),
  );
}
export function evadeHit(state, target, roll) {
  if (!state.order?.evasion[target]) return false;
  state.order.evasion[target] = false;
  return roll() < EVASION_CHANCE;
}
export function advanceOrder(state, actor) {
  const order = state.order;
  if (!order) return;
  if (state.kind === "wild") {
    order.round++;
    return;
  }
  order.acted[actor] = true;
  if (!order.acted[1 - actor]) {
    state.turn = 1 - actor;
    return;
  }
  order.round++;
  const tieStarter = (order.round - 1) % 2;
  state.turn =
    order.speed[0] === order.speed[1]
      ? tieStarter
      : order.speed[0] > order.speed[1]
        ? 0
        : 1;
  order.acted = [false, false];
  order.speed = [0, 0];
}
