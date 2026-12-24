# Cooperative raids and recovery

## Setup

Apply migration 015 with `npm run db:migrate`, register slash commands with `npm run bot:register`, then restart the bot. Set `NINJA_EVENT_ADMIN_ID` in the private environment to the Discord ID of the event owner. No external hosting is required.

The owner opens the Dragon event with /world event and then /raid open in a server. Only one active raid is allowed per server. A raid lasts at most one hour and cannot outlast the Dragon event. Closing the event expires active raids.

## Play

1. Each participant needs Kage rank, a Samurai Sword, all eight normal guardian relics, Fairy Relic, Dark Relic and Dragon's Tooth.
2. Use /raid join, then /raid status. Buttons on the status message submit actions for the clicking player. The action response is private and reports updated shared HP. Run /raid status again to refresh the public display.
3. Strike deals 1,800 damage. Heavy deals 3,500, costs 10 energy and requires two intervening actions before reuse. Focus restores energy. Guard reduces the incoming hit.
4. The boss changes attack patterns at 70,000 and 30,000 HP. Players who reach zero HP cannot act again. /raid leave forfeits eligibility and prevents rejoining that raid.
5. After victory use /raid claim. Rewards depend on damage and are limited to one Dragon raid per UTC start day. Pass the raid ID shown in the status footer to claim an older raid.

The cooperative raid is separate from the existing solo Dragon ritual. Raid rewards are XP and coins. The solo ritual remains the path to the Mythical Dragon Bond and Dragon element.

## Persistence and concurrency

PostgreSQL is authoritative. Member and raid updates, action receipts and rewards are transactional. Raid row locks serialize shared HP changes across bot processes. Discord interaction IDs deduplicate repeated actions, and database timestamps enforce a three-second per-member cooldown. Enrollment receipts prevent re-entry after account deletion during an active raid. Reward receipts survive account deletion to prevent repeat claims. Enrollment receipts older than 30 days after raid expiry are removed by the periodic cleanup.

The bot sweeps expired raids and ranked matches every 30 seconds. Use /battle-resume to recover an unexpired regular battle after a bot restart or lost message. Use /ranked status for ranked matches and /world battle for solo guardian battles. Expired regular battles cannot be resumed. Database transaction retries are limited to explicit serialization failures and deadlocks. Ambiguous commit failures are not retried automatically.

## Verification

- `npm run check` runs type checking, lint, formatting, build and tests.
- Set `PG_TEST_DATABASE_URL` to a disposable PostgreSQL database to run integration tests. CI provides a temporary PostgreSQL service.
- `node scripts/balance-elements.mjs 25 1729` runs seeded simulations across all 55 elemental pairs, alternating starting sides. The first argument is runs per side and the second is the seed. Results depend on the scripted move policy.
- `npm run economy:audit` reads the configured database and reports ledger mismatches, duplicate reward reasons, repeated ranked pairs and three-player win cycles. Review flags manually. Existing imported balances may need reconciliation. The command makes no changes and does not ban users.

The PostgreSQL integration test exercises 50 simultaneous members, capacity, shared damage, duplicate requests, cooldowns and concurrent claims using separate store instances. It does not replace a live Discord test or a network fault/load test.
