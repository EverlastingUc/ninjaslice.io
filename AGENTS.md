# NinjaSlice development instructions

## Purpose

Build NinjaSlice as a browser RPG and Discord game with shared, server-authoritative rules. Work incrementally. This file is the working guide for coding agents. Read it at the beginning of each task and update the progress section after verified changes.

## Sources and evidence

- Read README.md for the current setup.
- Read docs/NinjaSlice_Engineering_Worklist.md for proposed architecture, commands, rewards and deployment.
- Read docs/NinjaSlice_Naming_Registry.md for proposed names, IDs and mechanics.
- Inspect actual files, tests and current branch before changing anything. Repository behavior and test results establish implementation status. Planning documents describe intended scope.
- Treat names, balance numbers, hosting choices and command lists in the documents as proposals unless the user explicitly approves them or existing implementation establishes them.
- If sources disagree, record the discrepancy with file paths and the decision needed. Never invent completed features, test results, external integrations, credentials or user decisions.
- Do not treat a localStorage profile as an authenticated player. Never promote local balances to server balances without an explicitly designed migration.

## Working procedure

1. Read this file, relevant documents, current code and tests. Check git status and the current branch. Preserve unrelated changes.
2. Pick one coherent task or the phase the user requests. Identify dependencies and existing behavior. Explain the intended scope briefly.
3. Implement the smallest complete integration. Reuse existing modules where appropriate. Avoid placeholder handlers presented as working features.
4. Add tests for normal, invalid and boundary cases. For persistence or rewards also test concurrent requests and retries.
5. Run the relevant checks available in the repository. Record exact commands, results and any untested paths. If a check fails, diagnose and fix the change or report the specific blocker.
6. Review the diff for accidental changes, secrets, broken imports and mismatched documentation.
7. Update the progress section and relevant docs with actual results, remaining work and the next task. Keep historical entries concise.
8. Commit only the intended changes when authorized. The user prefers direct work on main and no pull requests. Check the current remote state before pushing. Never force-push or overwrite unrelated work.

## Architecture direction

- Keep web, API and Discord adapters separate from shared game rules.
- Proposed layout includes apps/web, apps/api, apps/bot, packages/domain, packages/db and packages/shared. Introduce each when needed and preserve the current static prototype until the replacement works.
- Use TypeScript for new application modules, PostgreSQL for durable state and Supabase Auth with Discord OAuth as the proposed initial sign-in method.
- Use discord.js Gateway for opt-in chat XP. Slash-only HTTP interactions are a separate possible deployment mode and require request signature verification.
- Store secrets only in environment configuration. Commit variable names in .env.example and exclude real credentials.
- Keep server-side authorization, validation and transaction guarantees in every feature from its first implementation.

## Domain invariants

- One verified Discord identity maps to one player. Verify sessions on the server and check resource ownership.
- A player selects one permanent starting village and element once. Additional elements require separate unlocks. Enforce the choice transactionally.
- Starting village proposals are Aquamarine (Water), Flamecrest (Fire), Voltaris (Electric) and Verdantia (Grass).
- Starter guide proposals are Aiko, Mira and Sora. Fighter proposals are Ren, Kai and Hayato.
- Stable IDs identify content. Display names may change without rewriting historical records.
- The server owns XP, currency, inventory, battle state and reward eligibility. Record balance changes in a ledger.
- Reward claims must be idempotent. Use unique period keys and atomic transactions. Specify UTC calendar boundaries when implementing the proposed reward rules.
- Battle actions must verify player ownership, turn version and cooldowns. Persist outcomes and rewards exactly once.
- Duels require both players' consent and expire when unanswered. Start with unranked play.
- Chat XP is opt-in per server, excludes bots and spam, and has cooldowns and daily limits. Avoid storing message content for XP.
- Admin actions require server-side permission checks and audit records.

## Phase order

The user prioritizes the Discord bot before website development. Use this order for current tracking. The older engineering worklist contains an earlier sequence.

1. Project foundation
2. Discord bot
3. Game data and naming
4. Player and village system
5. Combat engine
6. Rewards and economy
7. Database
8. Authentication
9. Multiplayer and ranking
10. Website interface
11. Security review
12. Hosting and deployment
13. Optimization and scaling
14. Public release

Build dependencies when needed for the current phase. The initial bot uses PostgreSQL and basic combat before the full database and combat phases. Record partial work below. Apply validation, authorization and tests throughout.

## Phase tracking

Baseline verified from the initial prototype and README at the time of writing

- Static index.html, styles.css and app.js exist.
- Local onboarding, village and companion selection, wild battle simulation, profile and local periodic rewards exist.
- Local storage is a prototype only.
- Server authentication, database, online duels and Discord integration were not established by the baseline.
- No deployment has been verified.

Current task status

- [x] Phase 1 verified complete (local foundation checks; CI result tracked separately)
- [ ] Phase 2 Discord bot complete (initial implementation pushed; live verification pending)
- [ ] Phase 3 verified complete
- [ ] Phase 4 verified complete
- [ ] Phase 5 verified complete
- [ ] Phase 6 verified complete
- [ ] Phase 7 verified complete
- [ ] Phase 8 authentication verified complete
- [ ] Phase 9 verified complete
- [ ] Phase 10 verified complete
- [ ] Phase 11 verified complete
- [ ] Phase 12 verified complete
- [ ] Phase 13 verified complete
- [ ] Phase 14 verified complete

Mark a phase complete only after its acceptance criteria are satisfied. Add partial progress below as evidence becomes available.

## Work log

### Discord bot — Deployment readiness

- Added optional HTTP liveness and readiness probes, Docker packaging and deployment instructions.
- Readiness checks Discord gateway status and database connectivity. Probe responses omit internal errors.
- npm run check passed with 52 tests and one skipped networked PostgreSQL test.
- Live deployment, Docker build and Discord login remain unverified. Configure runtime secrets and test guild before release.
- Next coding task: add a staging smoke-test procedure and operational monitoring.

### Discord bot — Speed, evasion and turn ordering

- Added version 2 battle ordering, Current Step, Flare Step, Flash Step and Briar Bind. Undertow and Thunder Pulse now slow on hit.
- Each duel round gives both players one action. Ties alternate first priority. Speed and slow affect the next round. Evasion has a 25% one-hit chance.
- Wild speed grants evasion and slow reduces the next retaliation by 25%. Marks now expire on the source's turns in version 2 so consecutive boundary turns preserve finishers.
- npm run check passed with 50 tests and one skipped networked PostgreSQL test. Local PGlite verified persisted ordering and turn authorization.
- The deterministic 4,800-match simulation produced 43–57% win rates under the fixed policy. Human balance and live Discord verification remain pending.
- Older active battles retain their previous rules. Register commands and restart the bot after updating. No migration is required.
- Next coding task: verify the deployed Discord bot and hosted PostgreSQL integration in a test server.

### Discord bot — Unique moves and cooldowns

- Added 16 elemental moves, /moves, battle move buttons, energy checks, per-player cooldowns and mark-consuming finishers.
- New battles snapshot move timing and marks. Existing battles retain their previous skill protocol. Item turns advance cooldowns.
- Tuned move damage and utility values using the deterministic pairwise simulation. The fixed policy produced 42–58% win rates across 400 matches per pairing.
- npm run check passed with 42 tests and one skipped networked PostgreSQL test. Local PGlite verified persisted moves, cooldown rejection, item settlement and ranked settlement.
- Live Discord and networked PostgreSQL remain unverified. Register commands and restart the bot after updating. No migration is required.
- Next coding task: design and test speed and evasion moves with fair turn ordering.

### Discord bot — Elemental combat effects

- Added Water shields, Fire burn, Electric charge and Grass healing to server-owned battle snapshots. Existing battles without elements remain neutral.
- Effects work in wild, unranked and ranked battles. Shared settlement handles burn victories during item use.
- npm run check passed with 35 tests and one skipped networked PostgreSQL test. Local PGlite verified item burn rewards and ranked burn rating settlement.
- The deterministic balance script ran 400 matches per distinct pairing with alternating initiative and a fixed skill-then-attack policy. Each element won 48–52% of each pairing in this narrow simulation.
- Live Discord, networked PostgreSQL and human balance testing remain unverified. No migration is needed for this change. Restart the bot after updating.
- Next coding task: expand the combat move registry with validated cooldowns and distinct moves.

### Discord bot — Elemental trials

- Added /element status, trial, equip and abandon with permanent unlocks and 15-minute trials.
- Added Water, Fire, Electric and Grass objectives, level 3 eligibility, server-owned turn checks and migration 005. Starting villages remain permanent.
- Equipped elements select the skill name for future battles. Skill damage and cost remain equal across elements.
- npm run check passed with 28 tests and one skipped networked PostgreSQL test. Local PGlite trial, unlock, stale action and equipped battle flows passed.
- Live Discord and networked PostgreSQL remain unverified. Run migrations, register commands and restart the bot after updating.
- Next coding task: elemental combat effects and balance tests.

### Discord bot — Ranked matchmaking

- Added /ranked join, status, cancel and /leaderboard.
- Added persistent matchmaking, provisional ranks, Elo updates, a two-match daily pair cap and timeout settlement.
- Added migration 004 and tests. npm run check passed with 24 tests and one skipped networked PostgreSQL integration test. Local PostgreSQL-compatible matchmaking, rating, pair cap, timeout and leaderboard flows passed.
- Live Discord and networked PostgreSQL remain unverified. Apply migrations and re-register commands before restarting the bot.
- Next coding task: elemental trials and permanent additional element unlocks.

### Discord bot — Shop and consumables

- Added /shop, /buy and /use for Field Tonic and Focus Draught.
- Purchases atomically check coins and inventory limits. Wild battle use consumes an item and a turn, with item events recorded in PostgreSQL.
- Added migration 003 and tests. npm run check passed with 21 tests and one skipped networked PostgreSQL integration test. Local PostgreSQL-compatible purchase and usage flows passed.
- Live Discord and networked PostgreSQL remain unverified. Apply migrations and re-register commands before restarting the bot.
- The ranked matchmaking and rating work is recorded above.

### Discord bot — Quests and inventory

- Added /quests, /quest claim and /inventory with persistent quest progress and collectible items.
- Added five quests, UTC daily resets, battle and daily reward event hooks, atomic claims and inventory grants.
- Added migration 002 and tests. npm run check passed with 18 tests and one skipped PostgreSQL integration test. Local PostgreSQL-compatible quest and inventory flows passed.
- Live Discord and networked PostgreSQL remain unverified. Run migrations and register commands after updating.
- The shop and item usage are recorded above.

### Discord bot — Opt-in chat XP

- Added /chatxp with Manage Server permission checks and per-server opt-in settings.
- Added GuildMessages handling without reading message content, a 60-second cooldown, 20 daily awards per server, deduplication and a ledger.
- Added versioned SQL migration tracking and chat XP schema, tests and setup instructions.
- npm run check passed locally with 15 passing tests and one skipped PostgreSQL integration test. A local PostgreSQL-compatible run verified cooldown, cap, deduplication and ledger behavior. Live Discord and networked database testing remain unverified.
- The quest and inventory work is recorded above. Live setup remains a separate task requiring credentials.

### Discord bot first — Initial implementation

- Added bot/ with Discord commands, onboarding, PostgreSQL schema and storage, rewards and basic wild and duel battles.
- Added registration, migration, setup documentation and tests. Website assets were left unchanged.
- Ran npm run check locally. Twelve tests passed; the optional live PostgreSQL test requires PG_TEST_DATABASE_URL. PostgreSQL-compatible schema and flow were also exercised using a local PGlite instance. This does not verify networked PostgreSQL concurrency.
- Discord login, command registration and a hosted database have not been verified. Ranked matchmaking is recorded in the latest entry.
- Live verification still requires a test Discord application and PostgreSQL.

### Phase 1 — Foundation

- Added npm workspace foundation, TypeScript configuration, lint and formatting checks, build and local server scripts, tests and GitHub Actions.
- Preserved root prototype assets. The typed progression module mirrors the existing level curve and awaits browser integration.
- Ran npm ci --offline and npm run check locally with Node 24.24.0. Typecheck, lint, formatting, build and 7 tests passed.
- npm reported the pinned ESLint 9 release as deprecated. Review supported lint tool versions when updating dependencies.
- GitHub Actions is configured; its remote result must be checked separately.
- Website interface work is deferred until the user prioritizes it.

### Initial documentation

- Added engineering worklist and naming registry under docs/.
- No application behavior was changed by this documentation task.
- Foundation work is recorded in the Phase 1 entry.

### Entry format for subsequent tasks

- Date and task
- Files changed
- Decisions and assumptions
- Checks run and results
- Remaining work or blockers
- Next actionable task

## Acceptance checks

- Foundation: reproducible install, type check, tests and build documented and passing.
- Web: responsive navigation, explicit mode selection, keyboard access, loading and error states.
- Data: unique IDs and valid references for villages, companions, moves and items.
- Identity and database: verified identity, isolated player records, migrations and ownership tests.
- Rewards: repeated and simultaneous claims cannot duplicate grants.
- Discord: test guild commands, private replies, permission checks and reconnect behavior.
- Combat: deterministic test fixtures, valid turns, bounded HP and energy, no replayed rewards.
- Multiplayer: consent, expiration, concurrent actions and rating updates tested.
- Hosting: staging smoke test, secrets configured securely, rollback and restore verified.
- Release: privacy and deletion flows, monitoring, backup restoration and beta feedback reviewed.

## Task prompt template

When resuming, use this instruction internally

"Read AGENTS.md and the relevant files in docs/. Inspect the current branch, code and tests. Work on the requested task or the next unverified phase. Separate observed behavior from proposed design. Implement the complete vertical slice, test it, review the diff and update the work log with evidence. Report remaining blockers honestly."

## Handoff

State the actual files changed, checks run, results, commit SHA if committed and next task. Do not claim that a service is live without a successful deployment check. If credentials or hosting access are missing, finish independent local work and identify the exact remaining setup.

## Latest bot phase follow-up

- Added persistent practice, village progression, companion recruitment and wild bonuses, private account export/deletion, and migration 007.
- Checks and remaining live verification are recorded in docs/BOT_PHASES.md.
- Next: run PostgreSQL integration tests against a disposable database, register commands in a test guild, and verify hosting, backups and rollback.

### Profile presentation and code formatting

- Added a private Discord profile embed with avatar, level progress, village, rank, battle statistics, rating, coins and companions.
- Formatted the browser prototype and included its JavaScript, HTML and CSS in formatting checks. Standardized selected interface and training messages.
- npm run check passed locally with 62 passing tests and one skipped database integration test. Live Discord rendering remains unverified.
- Next: verify the profile card in the test server after restarting the bot.

### Shared command limits and schema readiness

- Replaced process-local slash-command limits with atomic PostgreSQL windows and bounded expiration cleanup. Account export and deletion include the limit record.
- Readiness checks the running version's migration checksums. Migration execution and readiness share the same manifest loader.
- Verified npm run db:migrate and npm run check against a disposable local PostgreSQL instance. All 69 tests passed, including concurrent limits and migration ledger checks.
- Live Discord and hosted staging remain unverified. Next: verify staging health, backup restoration and rollback.

### Single-image battle presentation

- Added an original pixel-art PNG renderer for wild, duel and ranked battle messages. It composes scenery, characters, health panels and the latest action into one image.
- Battle controls remain Discord buttons. Server state remains authoritative; rendering never changes combat results. New battles snapshot fighter names and levels. Older battles use fallback labels.
- npm run check passed locally with 69 passing tests and 3 skipped database tests. Live Discord attachment rendering and networked PostgreSQL were not verified in this pass.
- Next: restart the bot and inspect a wild battle and a two-player duel in the test guild.

### Public cards and customization

- Made normal gameplay replies public, keeping account privacy and settings replies private.
- Added public target profiles with opt-out enforcement, editable title, color and motto, /rating and an embedded /help guide. Migration 009 stores appearance on ns_players.
- npm run check passed with 72 tests and 3 skipped database tests. Live Discord rendering and migration against the user's database remain unverified.
- Next: run migrations, register slash commands and restart the bot in the test guild.

### Level scaling and ranked ladder

- Added a growing XP curve, level-gated moves, longer finisher cooldowns, and 20 ranked thresholds ending at 100,000 ELO.
- Migration 010 preserves existing levels and proportional progress and records XP adjustments in the ledger. Battle messages now show status inside the PNG.
- Local PostgreSQL and automated checks passed. Live Discord rendering remains unverified.

### Profile backgrounds and element shards

- Added an eight-theme profile card, optional original PNG asset slots and background customization. The heading is NinjaSlice.
- Added eight elements, shard-funded unlocks and shard rewards for wild wins and daily claims. Migration 011 extends database constraints.
- npm run check passed against disposable PostgreSQL with 81 tests. Live Discord rendering remains unverified.

### Native battle embeds

- Removed the battle PNG renderer and attachment. Battles now use native embeds with the existing controls.
- Preserved the profile card and documented future item artwork filenames.
- npm run check passed with 76 tests and 4 PostgreSQL tests skipped.

### Discord application emoji presentation

- Added the 11 application emoji IDs visible in the NinjaSlice Developer Portal to a shared presentation registry.
- Element icons appear in profile embeds, village and element views, battle participant fields and elemental move buttons. The first help page previews all 11.
- Dark, Fairy and Dragon are preview-only until their game rules are implemented.
- npm run check passed with 80 tests and 4 PostgreSQL tests skipped. Live Discord rendering still requires a bot restart and visual verification.

### Farm and account controls

- Added two timed farm plots and private farm commands. Crops prepare existing battle supplies without direct currency, XP or shard grants.
- Added a confirmed progress reset that preserves rank, village, unlocks and claims. Deletion retains minimal reward receipts and cooldowns to limit repeat claims.
- Added migration 012 and PostgreSQL concurrency checks. Live Discord registration and rendering remain to be verified on the user's PC.
- Dark Underworld is a proposed name. Legendary events and Dragon's Tooth encounters remain design work.

### World exploration and Mythical Dragon

- World definitions and recipes live in bot/world-data.mjs. See docs/WORLD_GUIDE.md for locations, items, forging and event instructions.
- Added world travel, gathering, guardian battles, forging, legendary event controls and pet equipment. Migrations 013 and 014 add persistence.
- User-supplied Fang artwork lives in bot/assets/fangs. New battles use level-gated elemental moves.
- Standard checks and a disposable PostgreSQL integration test cover the ritual. Live Discord rendering requires a bot restart and command registration.

### Solo Dragon and recovery

- Each player has an independent Mythical Dragon encounter through /world challenge. No shared Dragon HP or cooperative raid commands.
- Migration 016 expires old shared raids while retaining historical records. Existing account balances remain unchanged.
- /battle-resume restores unexpired regular battles. /world battle restores the caller's guardian encounter.
- Wild encounters persist telegraphed enemy intent. Run npm run check and PostgreSQL integration tests.
- See docs/SOLO_DRAGON.md for the solo flow and verification.

### Attack upgrades

- Added per-move levels, Uncommon Element Shard spending, /move-upgrade and /moves upgrade details. New regular and ranked battles snapshot attack levels.
- Level 1 to 2 costs 250 shards. Later costs use a provisional 250 × current level squared curve, with a provisional level 100 cap and 2% base damage per level. Utility moves are unchanged.
- Migration 017 adds persistent levels and an upgrade ledger reason. Account reset and deletion remove attack levels.
- npm run check passed with 96 tests and 4 skipped. The PostgreSQL integration suite passed separately, including concurrent upgrade spending.
- Reward rates and high-level combat scaling need further balancing. Restart and register commands after migration.

### Wild roster and artwork

- Added 16 species across eight villages, with base HP, hit damage, behaviour and telegraphed signature bonuses. Existing encounters retain their previous base values.
- Registered the newly named slash and shard emojis and corrected the Fairy wing crystal name.
- Artwork requirements are in docs/WILD_ROSTER.md. High-level combat scaling, story artwork and live Discord verification remain open.

### Guided onboarding

- /start opens a Discord modal for the display name, starting village and one of four starter choices.
- Professor Jave and his wife Professor Marie introduce the journey after submission. The selected starter and name are persisted and shown on the profile.
- Initial starter names are provisional. Starter selection currently records identity and does not grant combat bonuses.
- Migration 018 adds onboarding fields. Migration 019 permits exploration in all eight world villages.
- Automated checks and disposable PostgreSQL integration tests passed. Verify modal rendering and submission in Discord after restarting the bot.

### Master conversations and essence records

- /world master opens elemental Master dialogue at the corresponding dojo, with introduction, history and trial topics.
- /world essence displays eight lore records. These do not grant items or combat effects.
- See docs/MASTER_AND_ESSENCE.md for commands, lore and remaining creative decisions.

### Village starters, wild roster and sound

- /start now assigns the starter from the chosen village. Three private tutorial scenes follow the professors' welcome.
- Starter stages unlock at provisional levels 16 and 36. /starter transform unlocks at 100 and grants a 10% regular/ranked attack bonus.
- Added 20 wild designs, including four shared Normal species. Preserve legacy encounter IDs. /explore uses autocomplete.
- /sound serves 18 original WAV cues. The deterministic generator is scripts/generate-sfx.mjs. Discord embeds cannot autoplay them.
- Optional portrait paths and tuning decisions are documented in docs/GAMEPLAY_ASSETS.md.
- npm run check and disposable PostgreSQL integration passed. High-level guardian balance and live Discord verification remain open.
