// Deterministic, telegraphed decisions. The next intent is stored with the battle.
export function chooseEnemyIntent(state) {
  const ai = state.enemyAI ?? {};
  if (ai.charged) return "strike";
  if (state.enemySignature && (state.version ?? 0) % 4 === 2) return "charge";
  const pattern = state.enemyPattern ?? "steady";
  const turn = state.version ?? 0;
  const guarding = Boolean(state.guards?.[1]);
  const protectedPlayer = Boolean(
    state.guards?.[0] || state.effects?.shield?.[0],
  );
  if (
    pattern === "defensive" &&
    !guarding &&
    state.hp[1] <= (state.maxHp?.[1] ?? 60) / 2 &&
    turn % 3 !== 1
  )
    return "guard";
  if ((pattern === "aggressive" || pattern === "swift") && turn % 3 === 0)
    return "charge";
  if (protectedPlayer && !guarding && pattern === "steady") return "charge";
  return "strike";
}
export function startEnemyAI(state) {
  state.enemyAI = { version: 1, charged: false, intent: "strike" };
  return state;
}
export function advanceEnemyAI(state, baseDamage) {
  const ai = state.enemyAI;
  const intent = ai.intent;
  let damage = 0;
  if (intent === "guard") state.guards[1] = true;
  else if (intent === "charge") ai.charged = true;
  else {
    damage = baseDamage + (ai.charged ? (state.enemySignature?.bonus ?? 5) : 0);
    ai.charged = false;
  }
  ai.intent = chooseEnemyIntent(state);
  return { intent, damage };
}
