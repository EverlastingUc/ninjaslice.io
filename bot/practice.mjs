import { randomUUID } from "node:crypto";
import { lockPlayers, transaction } from "./db.mjs";
export const practiceActions = ["attack", "guard", "skill"];
export function newPractice() {
  return {
    hp: 100,
    dummy: 80,
    energy: 30,
    turn: 0,
    status: "active",
    log: "Practice started.",
  };
}
export function practiceTurn(state, action) {
  if (
    state.status !== "active" ||
    (!practiceActions.includes(action) && action !== "focus")
  )
    throw new Error("Invalid practice action.");
  const s = structuredClone(state);
  if (action === "skill" && s.energy < 10)
    throw new Error("Not enough energy. Use Guard to recover energy.");
  s.turn++;
  if (action === "attack" || action === "skill") {
    const damage = action === "skill" ? 24 : 16;
    if (action === "skill") s.energy -= 10;
    s.dummy = Math.max(0, s.dummy - damage);
    s.log = "Dealt " + damage + " damage.";
  } else if (action === "focus") {
    s.energy = Math.min(30, s.energy + 10);
    s.log = "Energy restored.";
  } else {
    const recovered = Math.min(10, 30 - s.energy);
    s.energy += recovered;
    s.log = "Guard prepared. Energy restored: " + recovered + ".";
  }
  if (!s.dummy) s.status = "won";
  else {
    const damage = action === "guard" ? 4 : 10;
    s.hp = Math.max(0, s.hp - damage);
    s.log += " The training target dealt " + damage + " damage.";
    if (!s.hp || s.turn >= 12) s.status = "failed";
  }
  return s;
}
export function createPracticeStore(pool) {
  return {
    async start(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const r = await c.query(
          "SELECT * FROM ns_practice WHERE discord_id=$1 AND expires_at>now() AND state->>'status'='active'",
          [id],
        );
        if (r.rowCount) return r.rows[0];
        return (
          await c.query(
            "INSERT INTO ns_practice(discord_id,id,state) VALUES ($1,$2,$3) ON CONFLICT(discord_id) DO UPDATE SET id=EXCLUDED.id,state=EXCLUDED.state,expires_at=now()+interval '30 minutes' RETURNING *",
            [id, randomUUID(), newPractice()],
          )
        ).rows[0];
      });
    },
    async act(id, session, turn, action) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        const r = await c.query(
          "SELECT * FROM ns_practice WHERE discord_id=$1 AND id=$2 AND expires_at>now()",
          [id, session],
        );
        const p = r.rows[0];
        if (!p || p.state.turn !== turn || p.state.status !== "active")
          throw new Error("This practice button is unavailable or stale.");
        const state = practiceTurn(p.state, action);
        await c.query("UPDATE ns_practice SET state=$2 WHERE discord_id=$1", [
          id,
          state,
        ]);
        return { ...p, state };
      });
    },
    async status(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return (
          (
            await c.query(
              "SELECT * FROM ns_practice WHERE discord_id=$1 AND expires_at>now()",
              [id],
            )
          ).rows[0] ?? null
        );
      });
    },
    async abandon(id) {
      return transaction(pool, async (c) => {
        await lockPlayers(c, [id]);
        return (
          (await c.query("DELETE FROM ns_practice WHERE discord_id=$1", [id]))
            .rowCount > 0
        );
      });
    },
  };
}
