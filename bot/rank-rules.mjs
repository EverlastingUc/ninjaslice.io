export const INITIAL_RATING = 1000;
export const PLACEMENT_MATCHES = 5;
export function rankName(rating, matches) {
  if (matches < PLACEMENT_MATCHES) return "Provisional";
  if (rating >= 1800) return "Kage";
  if (rating >= 1600) return "Elite Jonin";
  if (rating >= 1400) return "Jonin";
  if (rating >= 1200) return "Chunin";
  if (rating >= 1000) return "Genin";
  return "Initiate";
}
export function ratingChange(winner, loser) {
  if (![winner, loser].every((r) => Number.isSafeInteger(r) && r >= 100))
    throw new Error("Invalid rating");
  const expected = 1 / (1 + 10 ** ((loser - winner) / 400));
  return Math.max(1, Math.round(32 * (1 - expected)));
}
export function ratingWindow(waitMs) {
  return Math.min(500, 200 + 50 * Math.floor(Math.max(0, waitMs) / 60000));
}
export function compatible(a, b, now = Date.now()) {
  const difference = Math.abs(a.rating - b.rating);
  return (
    difference <=
    Math.min(
      ratingWindow(now - new Date(a.joined_at).getTime()),
      ratingWindow(now - new Date(b.joined_at).getTime()),
    )
  );
}
// Caller holds both player locks and the battle lock.
export async function ensureRankings(c, ids) {
  await c.query(
    "INSERT INTO ns_rankings(discord_id) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING",
    [ids],
  );
}
export async function applyRankResult(c, battle, winner) {
  const loser = winner === battle.p1 ? battle.p2 : battle.p1;
  if (!loser || ![battle.p1, battle.p2].includes(winner))
    throw new Error("Invalid ranked result");
  await ensureRankings(c, [winner, loser]);
  const r = await c.query(
    "SELECT discord_id,rating FROM ns_rankings WHERE discord_id=ANY($1::text[]) ORDER BY discord_id FOR UPDATE",
    [[winner, loser]],
  );
  const ratings = new Map(r.rows.map((row) => [row.discord_id, row.rating]));
  const wr = ratings.get(winner),
    lr = ratings.get(loser),
    delta = ratingChange(wr, lr);
  const loss = Math.min(lr - 100, delta);
  await c.query(
    "UPDATE ns_rankings SET rating=rating+$2,matches=matches+1,wins=wins+1 WHERE discord_id=$1",
    [winner, delta],
  );
  await c.query(
    "UPDATE ns_rankings SET rating=rating-$2,matches=matches+1,losses=losses+1 WHERE discord_id=$1",
    [loser, loss],
  );
  await c.query(
    "INSERT INTO ns_ranked_results(battle_id,p1,p2,winner,winner_delta,loser_delta,winner_rating,loser_rating) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
    [
      battle.id,
      battle.p1,
      battle.p2,
      winner,
      delta,
      loss,
      wr + delta,
      lr - loss,
    ],
  );
  return {
    winner,
    loser,
    delta,
    loss,
    winnerRating: wr + delta,
    loserRating: lr - loss,
  };
}
