# Discord bot delivery phases

This record covers the bot and its supporting services. Local verification and live deployment are separate acceptance steps.

| Phase | Scope | Evidence and status |
| --- | --- | --- |
| 1 | Command discovery | Slash command registration and paginated help implemented. Register commands against a test guild to verify Discord rendering. |
| 2 | Player statistics | Private stats and achievement milestones implemented from completed battles. PostgreSQL integration verification remains required. |
| 3 | Battle history | Private, paginated history implemented, including ranked winners. Verify against a populated database. |
| 4 | Ranked notifications | Opt-in notifications and match-ready DM implemented. Delivery depends on Discord permissions and user DM settings. |
| 5 | Economy | Daily, weekly and one-time quests, rewards and inventory implemented. Verify concurrent claims on PostgreSQL. |
| 6 | Training and exploration | Single-turn training and selectable wild encounters implemented. Full multi-turn training and village progression remain open. |
| 7 | Enemies and companions | Enemy registry and attack modifiers implemented. Companion biographies are available. Recruitable companions and persistent companion abilities remain open. |
| 8 | Privacy and moderation | Private leaderboard preference, opt-in notifications, permission-gated moderation audit and command rate limiting implemented. Account export/deletion and shared rate limiting remain open. |
| 9 | Operations | Health endpoints, structured command telemetry and staging smoke script available. Hosting configuration, alerting, backup and restore need live verification. |
| 10 | Release | Local automated checks and deployment instructions available. Discord guild beta, hosted PostgreSQL integration, rollback drill and release sign-off remain open. |

## Staging verification

1. Provision a separate PostgreSQL database and Discord test application. Configure secrets using the deployment guide.
2. Run migrations and register guild commands using the configured environment.
3. Run npm run check with PG_TEST_DATABASE_URL pointing to a disposable PostgreSQL database.
4. Run HEALTH_URL=https://your-staging-origin node scripts/staging-smoke.mjs.
5. Test two accounts through queue, combat, timeout, privacy preferences and reward claims.
6. Verify backup restoration in a separate database and rollback to the previous application revision before production release.

Keep tokens and database URLs out of source control. The in-process command limiter resets on restart and does not coordinate across replicas.
