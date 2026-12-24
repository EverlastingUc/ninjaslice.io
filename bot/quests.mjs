import { worldItems } from "./world-data.mjs";
export const items = Object.freeze({
  ...Object.fromEntries(
    Object.entries(worldItems).map(([id, [name, description]]) => [
      id,
      { name, description },
    ]),
  ),
  element_shard: {
    name: "Element Shard",
    description: "Unlock additional elements.",
  },
  field_tonic: {
    name: "Field Tonic",
    description: "Restores 20 HP in a wild battle.",
  },
  focus_draught: {
    name: "Focus Draught",
    description: "Restores 10 energy in a wild battle.",
  },
  training_scroll: {
    name: "Training Scroll",
    description: "A keepsake from onboarding.",
  },
  wild_emblem: {
    name: "Wild Emblem",
    description: "A trophy for wild encounters.",
  },
  duel_emblem: {
    name: "Duel Emblem",
    description: "A trophy for winning a duel.",
  },
  supply_token: {
    name: "Supply Token",
    description: "A token from daily supplies.",
  },
});
export const quests = Object.freeze([
  {
    id: "weekly_hunter",
    name: "Weekly Hunter",
    event: "wild_win",
    target: 10,
    weekly: true,
    xp: 60,
    coins: 90,
    item: "wild_emblem",
  },
  {
    id: "weekly_rival",
    name: "Weekly Rival",
    event: "duel_win",
    target: 3,
    weekly: true,
    xp: 60,
    coins: 90,
    item: "duel_emblem",
  },
  {
    id: "element_seeker",
    name: "Element Seeker",
    event: "element_unlock",
    target: 1,
    xp: 30,
    coins: 40,
    item: "training_scroll",
  },
  {
    id: "first_steps",
    name: "First Steps",
    event: "onboarding",
    target: 1,
    daily: false,
    xp: 10,
    coins: 20,
    item: "training_scroll",
  },
  {
    id: "wild_apprentice",
    name: "Wild Apprentice",
    event: "wild_win",
    target: 1,
    daily: false,
    xp: 20,
    coins: 30,
    item: "wild_emblem",
  },
  {
    id: "friendly_rival",
    name: "Friendly Rival",
    event: "duel_win",
    target: 1,
    daily: false,
    xp: 30,
    coins: 40,
    item: "duel_emblem",
  },
  {
    id: "daily_hunter",
    name: "Daily Hunter",
    event: "wild_win",
    target: 3,
    daily: true,
    xp: 15,
    coins: 20,
    item: "wild_emblem",
  },
  {
    id: "steady_progress",
    name: "Steady Progress",
    event: "daily_claim",
    target: 1,
    daily: true,
    xp: 5,
    coins: 10,
    item: "supply_token",
  },
]);
export function questPeriod(quest, date = new Date()) {
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid quest date");
  if (quest.weekly) {
    const monday = new Date(date);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    return "week:" + monday.toISOString().slice(0, 10);
  }
  return quest.daily ? date.toISOString().slice(0, 10) : "once";
}
// Call inside the transaction holding the player's row lock.
export async function advanceQuests(c, id, event, date = new Date()) {
  for (const q of quests.filter((q) => q.event === event)) {
    await c.query(
      "INSERT INTO ns_quest_progress(discord_id,quest_id,period_key,progress) VALUES ($1,$2,$3,1) ON CONFLICT (discord_id,quest_id,period_key) DO UPDATE SET progress=LEAST(ns_quest_progress.progress+1,$4)",
      [id, q.id, questPeriod(q, date), q.target],
    );
  }
}
