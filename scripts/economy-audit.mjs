import { createPool } from "../bot/db.mjs";
const pool = createPool();
try {
  // One consistent read snapshot, with no mutations or automatic sanctions.
  const c = await pool.connect();
  try {
    await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const balances = (
      await c.query(`
      SELECT p.discord_id,p.xp,p.coins,COALESCE(sum(l.xp_delta),0)::text AS ledger_xp,
        COALESCE(sum(l.coin_delta),0)::text AS ledger_coins
      FROM ns_players p LEFT JOIN ns_ledger l USING(discord_id)
      GROUP BY p.discord_id,p.xp,p.coins
      HAVING p.xp<>COALESCE(sum(l.xp_delta),0) OR p.coins<>COALESCE(sum(l.coin_delta),0)
      ORDER BY p.discord_id`)
    ).rows;
    const duplicates = (
      await c.query(`
      SELECT discord_id,reason,count(*)::int AS entries FROM ns_ledger
      WHERE reason LIKE 'battle:%' OR reason LIKE 'raid:%'
      GROUP BY discord_id,reason HAVING count(*)>1 ORDER BY discord_id,reason`)
    ).rows;
    const pairs = (
      await c.query(`
      SELECT least(p1,p2) AS player_a,greatest(p1,p2) AS player_b,count(*)::int AS matches
      FROM ns_ranked_results WHERE created_at>now()-interval '24 hours'
      GROUP BY least(p1,p2),greatest(p1,p2) HAVING count(*)>2 ORDER BY matches DESC`)
    ).rows;
    const triangles = (
      await c.query(`
      WITH edges AS (
        SELECT DISTINCT winner AS w, CASE WHEN winner=p1 THEN p2 ELSE p1 END AS l
        FROM ns_ranked_results WHERE created_at>now()-interval '24 hours'
      )
      SELECT DISTINCT a.w AS player_a,b.w AS player_b,d.w AS player_c
      FROM edges a JOIN edges b ON a.l=b.w JOIN edges d ON b.l=d.w AND d.l=a.w
      WHERE a.w<b.w AND a.w<d.w AND b.w<>d.w
      ORDER BY a.w,b.w,d.w LIMIT 100
    `)
    ).rows;
    await c.query("COMMIT");
    console.log(
      JSON.stringify(
        {
          balanceMismatches: balances,
          duplicateRewards: duplicates,
          repeatedRankedPairs: pairs,
          coordinatedWinCyclesForReview: triangles,
        },
        null,
        2,
      ),
    );
    if (balances.length || duplicates.length) process.exitCode = 1;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
} finally {
  await pool.end();
}
