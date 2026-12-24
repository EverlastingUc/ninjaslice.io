# Discord bot delivery phases

This record covers the bot and its supporting services. Local verification and live deployment are separate acceptance steps.

| Phase | Scope | Evidence and status |
| --- | --- | --- |
| 1 | Command discovery | Slash command registration and paginated help implemented. Register commands against a test guild to verify Discord rendering. |
| 2 | Player statistics | Private stats and achievement milestones implemented from completed battles. PostgreSQL integration verification remains required. |
| 3 | Battle history | Private, paginated history implemented, including ranked winners. Verify against a populated database. |
| 4 | Ranked notifications | Opt-in notifications and match-ready DM implemented. Delivery depends on Discord permissions and user DM settings. |
| 5 | Economy | Daily, weekly and one-time quests, rewards and inventory implemented. Verify concurrent claims on PostgreSQL. |
| 6 | Training and exploration | Persistent multi-turn practice and village encounter progress implemented. Three village wins unlock its veteran where available. |
| 7 | Enemies and companions | Enemy registry and attack modifiers implemented. Recruit one companion after three wins for a wild-battle shield or energy bonus. |
| 8 | Privacy and moderation | Private leaderboard preference, opt-in notifications, moderation audit, shared PostgreSQL command rate limiting and private account export/deletion implemented. Live Discord verification remains open. |
| 9 | Operations | Health endpoints with migration checksum verification, structured command telemetry and staging smoke script available. Hosting configuration, alerting, backup and restore need live verification. |
| 10 | Release | Local automated checks and deployment instructions available. Discord guild beta, hosted PostgreSQL integration, rollback drill and release sign-off remain open. |

## Staging verification

1. Provision a separate PostgreSQL database and Discord test application. Configure secrets using the deployment guide.
2. Run migrations and register guild commands using the configured environment.
3. Run npm run check with PG_TEST_DATABASE_URL pointing to a disposable PostgreSQL database.
4. Run HEALTH_URL=https://your-staging-origin node scripts/staging-smoke.mjs.
5. Test two accounts through queue, combat, timeout, privacy preferences and reward claims.
6. Verify backup restoration in a separate database and rollback to the previous application revision before production release.

Keep tokens and database URLs out of source control. Slash-command limits use PostgreSQL and are shared across workers. Expired windows are removed in bounded batches. Database failures prevent command execution.

## Account controls and progression

- /training start resumes a practice session; /training status and /training abandon manage it. Sessions expire after 30 minutes.
- /explore without an enemy shows village progress. Select an enemy to enter an encounter. Veteran encounters require three wins in that village.
- /companions list shows effects. /companions equip recruits after three battle wins. Bonuses apply to wild encounters only.
- /privacy export returns a private JSON attachment of account data. Exports above 8 MB require an operator-assisted export.
- /privacy delete confirm:true permanently deletes the account and associated shared battle records, including opponents' access to those records. Opponent ratings and rewards remain unchanged. Active battles must be finished first. Server administrative audit records associated with the account are removed or anonymized as applicable.

Run migrations before restarting the bot. Test deletion and restore procedures with disposable accounts in staging. Production deployment and Discord command registration require operator credentials.

## Single-image battle display

Wild, unranked and ranked battles attach one generated pixel-art PNG to the Discord message. The image combines scenery, characters, HP bars and a short action log. The existing attack, guard, focus and elemental move buttons remain below the message. Each resolved action updates the image and replaces the previous attachment. The full text log remains available in the message.

The renderer uses original procedural artwork and needs no image service. Names and levels are snapshotted for new battles; existing battles use fallback labels. Live Discord rendering remains to be checked in the test guild.

## Public player cards and command visibility

- Gameplay commands, including /wild and /battle, now respond publicly in the channel. /privacy and /settings remain private, as do errors and setup ownership checks.
- /profile optionally accepts a user. Players who enabled the private profile preference remain hidden from other users and the leaderboard.
- /customize set changes the caller's title, accent color and short motto. /customize reset restores defaults. Migration 009 stores these choices on the player record.
- /help displays the paginated command guide. /rating explains ELO and rank thresholds.
- Ranked wins and losses update ELO after completed ranked duels. Wild and unranked battles do not change ELO.
- Run migrations and re-register slash commands after updating. Live Discord rendering still requires verification.

## Level progression and ranked ladder

- Level L to L+1 costs 100 × L XP. Lifetime XP at level L starts at 50 × L × (L−1).
- Migration 010 converts existing XP to preserve the old level and proportional progress, with an adjustment recorded in the XP ledger. Back up the database before migration.
- Elemental moves unlock at levels 1, 3, 5, 8 and 15. Finishers have eight following turns of cooldown. Existing active battles retain their previous move rules.
- The ranked ladder has 20 named ranks, from Initiate to Kage at 100,000 ELO. Five placement matches are required. /rating displays the thresholds.
- Battle messages show the PNG and buttons with the status and action log inside the image. Discord text outside the embed is cleared.
- Run migrations, register commands and restart the bot after updating.

## Profile artwork and Element Shards

- /profile shows a composed card with the NinjaSlice heading. /customize set accepts title, color, motto and background. /customize reset restores defaults.
- Eight optional background PNG files can be placed in bot/assets/profile-backgrounds. The README there lists filenames and recommended dimensions. Built-in scenes are used until original artwork is supplied.
- The starting element remains free. At level 3, /element unlock spends 10 Element Shards for another element. /element trial also costs 10 shards on a successful trial. Existing unlocks are retained.
- Wild wins award 1 shard and /daily awards 3. Shards are recorded in inventory and item events. /element equip selects an unlocked element.
- Ice, Rock, Flying and Steel now have trials and level-gated move sets alongside Water, Grass, Fire and Electric.
- Migration 011 extends element constraints and stores the selected background. Back up before migrating.

## Battle presentation update

Battle PNGs have been removed. Wild and duel battles display their status
and action log in a native Discord embed with the existing buttons.
The customizable profile PNG remains available.

Item artwork filenames and dimensions are listed in bot/assets/items/README.md.
Item images are not attached to messages yet.
