# NinjaSlice.io — Engineering Worklist and Product Plan

Prepared 23 December 2026. Scope is planning and research. No repository changes or hosting purchases are included.

## 1. Starting point

NinjaSlice is a multiplayer gaming community with a Discord RPG and a website. The earlier plan specifies /start, website sign-in, village selection, a female guide and a male fighter, one permanent starting element, wild fights, duels, profiles and periodic rewards. Chat activity and fights contribute to progression. Other elements can be earned later through separate methods.

The main branch currently has a static prototype in index.html, styles.css and app.js. It supports local setup, four villages, six placeholder companions, simulated wild fights, XP, local rewards and a profile. It stores one profile in localStorage. It has no authenticated accounts, server-authoritative state, online duels, Discord app, database or deployable backend. Its reward intervals use rolling 30/365 days and its combat values are placeholders. Existing local profiles must never be treated as verified accounts or silently migrated with their balances.

## 2. Reference bot research

This is a representative review of public commands from several gaming bots. Command names below belong to the referenced bots and may change. It is impractical to enumerate every Discord gaming bot. NinjaSlice should use its own characters, assets, text and rules.

| Reference | Observed commands or functions | NinjaSlice application |
|---|---|---|
| Dank Memer | /daily, /profile, /quests, /fight quick, /fight create, /fight ranking, /fight history, /friends list, /fish catch, /fish shop | Clear recurring rewards, duel history, quests and a central menu |
| Pokétwo | pokemon/p inventory, first/next/previous navigation, shop, buy, quests, trade, market and battle | Paginated collections, readable inventory, item sinks and explicit trade confirmation |
| Mudae | profile, pokeprofile, pokeduel and command aliases or role restrictions in its help | Collection display, challenge interactions and server configuration |
| Discord official examples | slash commands, buttons, select menus, modals, ephemeral replies | Discoverable commands and private onboarding or error feedback |

Sources: https://dankmemer.lol/commands ; https://docs.poketwo.net/basics/your-pokemon ; https://docs.poketwo.net/economy/currencies-and-items ; https://mudae.net/bot/help ; https://docs.discord.com/developers/quick-start/getting-started

Design decision: use native slash commands first. Expose a short beginner menu and group related commands under subcommands. Avoid copying proprietary content. The following catalog is proposed NinjaSlice scope, with priorities indicated. It is a worklist, not a claim of implemented functionality.

## 3. Village and companion catalog

| Village | Starting element | Theme | Status |
|---|---|---|---|
| Aquamarine | Water | Lakes, canals and defensive techniques | Name previously suggested, theme proposed |
| Flamecrest | Fire | Volcanic training grounds and pressure | Name previously suggested, theme proposed |
| Voltaris | Electric | Storm towers and speed | Name previously suggested, theme proposed |
| Verdantia | Grass | Forest routes and recovery | Name previously suggested, theme proposed |

Starting element is permanent and can be selected once. No switching after confirmation. Unlock additional elements through separately defined quests or trials. Require an explicit final confirmation displaying this restriction. Enforce it in the database, including concurrent requests.

Prototype guide names Aiko, Mira and Sora. Prototype fighter names Ren, Kai and Hayato. These are initial placeholders. Finalize original biographies, portraits, accessibility text, starting stats and ability descriptions before releasing them. Choose one guide and one fighter from three each. Decide whether companions are cosmetic or affect mechanics before balancing ranked play.

## 4. Command catalog

P0 means needed for the first usable release. P1 means after core reliability. P2 means later. All entries are proposed.

| Command | Priority | Behavior |
|---|---|---|
| /start | P0 | Begin onboarding and provide a short-lived website link |
| /help | P0 | Show categories and command explanations |
| /profile [user] | P0 | Show public level, village, rank and selected companions |
| /wild | P0 | Start a server-owned PvE encounter with turn controls |
| /battle user | P0 | Send a duel invitation with accept, decline and expiration |
| /daily | P0 | Claim daily reward if available |
| /weekly | P0 | Claim weekly reward if available |
| /monthly | P1 | Claim monthly reward |
| /yearly | P1 | Claim yearly reward |
| /rewards | P0 | Show availability and next eligible times |
| /inventory [page] | P0 | List owned items with quantities and pagination |
| /quests | P0 | Show active objectives and progress |
| /quest claim id | P1 | Claim a completed quest once |
| /leaderboard [scope] | P1 | Show opted-in global or server rankings |
| /shop [category] | P1 | Browse item catalog and prices |
| /buy item quantity | P1 | Validate balance and purchase atomically |
| /equip item | P1 | Equip an owned compatible item |
| /character | P1 | Inspect guide and fighter |
| /element | P1 | View permanent starting element and earned unlocks |
| /trial element | P1 | Start an eligible unlock trial |
| /history [page] | P1 | Show completed battle history |
| /friends add user | P1 | Request friendship with consent |
| /friends list | P1 | List accepted friends |
| /trade user | P2 | Open a trade session with confirmation on both sides |
| /village | P1 | Show village information and progression |
| /explore | P1 | Start a bounded exploration encounter |
| /settings | P0 | Set privacy and notification preferences |
| /admin configure | P1 | Configure allowed game channels with permission checks |
| /admin audit | P1 | Inspect privileged audit events |
| /help status | P1 | Report service health without exposing secrets |

Use command permissions for admin actions and check authorization on the server. Never trust a button custom ID, user argument or browser-supplied balance. Limit command payload and page size. Return friendly cooldown times and use private replies for sensitive state. Register commands in a test guild before global rollout.

## 5. Website and onboarding

Pages are proposed as /, /signin, /onboarding, /dashboard, /village, /battle, /inventory, /quests, /leaderboard, /profile and /settings. Show modes and selection before entering a match. Use a responsive dashboard with cards, current player summary, progress and clear navigation. Provide loading, empty, expired-session and error states.

Recommended first identity provider is Discord OAuth through Supabase Auth. Configure the Discord application and the Supabase callback in the developer portal. Use the official provider integration and authorization-code/PKCE flow where applicable. The browser receives a session and sends it to a trusted API. Verify the session server-side and map the verified Discord provider identity to a player record. Do not identify a player using a client-provided Discord ID or email. Request only necessary scopes. Keep client secrets in server configuration. Configure exact redirect allowlists, CSRF/state protections through the auth library, logout and session expiration.

When /start is used, return an ephemeral link to the website. After login, verify the signed-in Discord identity matches the initiating player if a linking token is used. Use a short-lived, single-use server-side token and store only its hash. Existing users go to the dashboard. New users complete village and companion selection. Confirm in a single database transaction. Email/password login is a later option requiring email delivery and recovery.

## 6. Rewards and economy

Start with XP and one non-cash currency, Ninja Coins. No real-money purchases or cash redemption in the initial release. All numbers below are proposed tuning values.

| Source | Proposed reward | Eligibility |
|---|---|---|
| Daily | 20 XP, 25 coins | Once per UTC day |
| Weekly | 100 XP, 150 coins | Once per ISO week in UTC |
| Monthly | 250 XP, 400 coins | Once per UTC calendar month |
| Yearly | 500 XP, 800 coins | Once per UTC calendar year |
| Wild win | 30 XP, 10 coins | First 10 eligible wins per UTC day, then reduced XP or no coins |
| Duel | Rating change, small XP | Completed accepted duel only, anti-farming limits |
| Quest | Configured XP and coins | Verified objective and one claim per quest instance |
| Chat activity | Small XP increment | Eligible messages with cooldown, daily cap and anti-spam |

Calendar reset rules deliberately differ from the prototype's rolling periods. Announce UTC boundaries in the UI and display local time to users. Store timestamps in UTC. Make rewards idempotent using a unique key on player, reward type and period. Write ledger entry, balance and XP changes in the same transaction. A retry returns the original result. Do not grant XP for bot messages, edits or repeated spam. Enable chat XP only in opted-in servers with required permissions and intent approval where applicable. Avoid storing message content for XP tracking.

Track sinks such as consumables and cosmetic purchases. Audit coin supply and investigate abnormal gains. No client-side timers for authorization. Provide admin adjustment reason and a ledger entry for every adjustment.

## 7. Combat rules

Proposed MVP turn-based combat has HP, attack and one defensive action. Generate an encounter on the server with a versioned ruleset and secure randomness where needed. Each action includes a battle ID, expected turn version and idempotency key. Check ownership, current turn, cooldowns and status. Resolve exactly once under a transaction or per-battle serialized state. Persist outcome and reward atomically. Reject stale actions and display the current state. Set turn timeouts and retreat rules.

For PvP, invite a specific user, expire pending challenges, require both players to accept, lock both participants into one active match, and record turns. Use unranked matches first. Add ranked Elo only after balancing, placement, inactivity and disconnect policies are specified. Check for repeated opponents and reward farming. Test element matchups before introducing advantages.

## 8. Architecture and file worklist

Proposed stack is TypeScript, Node.js, Fastify, PostgreSQL/Supabase Auth, and discord.js for Gateway events. Keep the existing static UI initially and migrate incrementally to typed modules. Use shared domain logic for website and bot. An HTTP-only alternative can use signed Discord interactions and Workers, but it does not receive ordinary chat messages without a Gateway connection.

| File or directory | Work |
|---|---|
| package.json, tsconfig.json | Workspace scripts, strict TypeScript, build and test commands |
| apps/web/ | Move current HTML, CSS and JS into a web app without losing existing UI |
| apps/web/src/auth.ts | OAuth initiation, session handling and sign-out |
| apps/web/src/api.ts | Authenticated API requests and error handling |
| apps/web/src/onboarding.ts | Village and companion selection with confirmation |
| apps/web/src/dashboard.ts | Modes, progress, profile and navigation |
| apps/web/src/battle.ts | Render server battle state and submit actions |
| apps/api/src/server.ts | HTTP server, health endpoint and shutdown |
| apps/api/src/routes/players.ts | Verified profile and onboarding endpoints |
| apps/api/src/routes/battles.ts | Start, act, invite, accept and retreat endpoints |
| apps/api/src/routes/rewards.ts | Availability and atomic claims |
| apps/api/src/middleware/auth.ts | Verify auth token and map provider identity |
| apps/bot/src/index.ts | Discord Gateway lifecycle and graceful shutdown |
| apps/bot/src/commands/ | Slash command handlers grouped by player, battle, rewards and admin |
| apps/bot/src/register.ts | Register test-guild or global commands explicitly |
| apps/bot/src/events/message-create.ts | Opt-in chat XP, filters and throttling |
| apps/bot/src/interactions.ts | Route buttons and menus with ownership checks |
| packages/domain/src/villages.ts | Versioned village and element definitions |
| packages/domain/src/combat.ts | Pure turn resolution and balance rules |
| packages/domain/src/rewards.ts | Eligibility and period calculation |
| packages/domain/src/progression.ts | XP and level thresholds |
| packages/db/migrations/ | Versioned SQL schema and constraints |
| packages/db/src/ | Transactions, queries and typed repositories |
| packages/shared/src/ | Request schemas and response types |
| tests/ | Unit, integration, concurrency and end-to-end tests |
| .env.example, .gitignore | Document variable names and exclude real secrets |
| .github/workflows/ci.yml | Type check, lint, tests and build |
| docs/ | Setup, deployment, balance, privacy and incident runbooks |

Proposed API routes include GET /health, GET /me, POST /onboarding/complete, GET /rewards, POST /rewards/:type/claim, POST /battles/wild, POST /battles/:id/actions, POST /duels, POST /duels/:id/accept and GET /profile/:id. Validate inputs and authorization at every boundary. Public profiles expose only opted-in fields.

## 9. Database

Tables to create in migrations include players, villages, companions, player_elements, wallets, ledger_entries, reward_claims, battles, battle_participants, battle_actions, quest_definitions, player_quests, guild_settings and audit_events. Add friendship and trade tables later. Use unique provider identity mappings, foreign keys, nonnegative balances, unique starting-element constraint and unique reward period claims. Index player history and active encounters. Use row-level security for any exposed Supabase tables and restrictive database roles. Keep service credentials server-side. Use parameterized SQL and verify authorization even when using privileged connections.

## 10. Free hosting research

| Provider | Suitable use | Limits and cautions |
|---|---|---|
| Cloudflare Pages | Static frontend | Static requests are free and unlimited under documented Pages terms. Functions consume Workers quotas |
| Cloudflare Workers | HTTP API and slash interactions | Free plan documents 100,000 requests/day and 10 ms CPU per request. Check runtime compatibility. A long-running Node Gateway process is unsuitable |
| Supabase Free | Auth and PostgreSQL | Free projects may pause after low activity over seven days. Check current quotas and backups |
| Oracle Cloud Always Free | Linux VM for Node API and Gateway | Home-region capacity may be unavailable. Idle compute can be reclaimed. Account verification and billing safeguards matter |
| Render Free | Development HTTP web service or static site | Free web services can spin down after inactivity. Free background workers are not listed as a free service type. Avoid relying on it for continuous Gateway chat XP |
| GitHub Pages | Static documentation or prototype | Cannot run server-side Node, database or OAuth secrets. Review Pages usage limits and terms |

Recommended low-cost experiment is Cloudflare Pages for UI, Supabase for Auth/database and a VM for the Gateway and API if available. Alternative is HTTP interactions on Workers for commands, with chat XP disabled until a Gateway service is available. Do not assume free hosting has an uptime guarantee. Set usage alerts, budget controls and review provider terms before deployment. No external deployment has been made.

Official references
- https://developers.cloudflare.com/pages/functions/pricing/
- https://developers.cloudflare.com/workers/platform/limits/
- https://supabase.com/pricing
- https://supabase.com/docs/guides/platform/free-project-pausing
- https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm
- https://render.com/docs/free
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://supabase.com/docs/guides/auth/social-login/auth-discord

## 11. Discord connection

Create a Discord application in the developer portal. Configure bot installation with bot and applications.commands scopes when using a Gateway bot. Request only required channel permissions. Store DISCORD_BOT_TOKEN, DISCORD_APPLICATION_ID and relevant environment IDs securely. Enable message events and necessary intents only when chat XP is implemented. Review privileged intent requirements. For an HTTP interactions endpoint verify Discord Ed25519 signatures over the raw body and timestamp, respond to PING and acknowledge interactions promptly. Use deferred responses for slow work. Handle 429 responses according to rate-limit headers. Do not expose tokens in logs or frontend bundles.

Official references
- https://docs.discord.com/developers/platform/bots
- https://docs.discord.com/developers/quick-start/getting-started
- https://docs.discord.com/developers/topics/oauth2
- https://docs.discord.com/developers/events/gateway
- https://docs.discord.com/developers/topics/rate-limits

## 12. Phased roadmap

### Phase 1 — Foundation
- [ ] Preserve current prototype and record baseline behavior.
- [ ] Add TypeScript workspace, package scripts, CI and tests.
- [ ] Extract village, progression and combat rules into shared modules.
- [ ] Document environment variables and local setup.
Acceptance — clean install, type check, tests and production build pass.

### Phase 2 — Identity and persistence
- [ ] Create Supabase project and configure Discord OAuth.
- [ ] Add migrations and access policies.
- [ ] Verify sessions in API and create player records.
- [ ] Implement one-time village and companion selection.
- [ ] Add sign-out, errors and account recovery guidance.
Acceptance — two users have isolated profiles; duplicate onboarding cannot change the starting element.

### Phase 3 — Rewards and website
- [ ] Replace localStorage authority with API requests.
- [ ] Build reward ledger, UTC periods and idempotent claims.
- [ ] Add dashboard, inventory, quests and profile states.
- [ ] Implement accessibility and mobile navigation checks.
Acceptance — concurrent claims yield one reward, and progress survives sign-out.

### Phase 4 — Discord commands
- [ ] Configure test guild and secrets.
- [ ] Implement /start, /help, /profile, /rewards and /daily.
- [ ] Connect commands to the same domain services as the website.
- [ ] Add buttons, private responses and rate-limit handling.
Acceptance — Discord and website show the same verified player state.

### Phase 5 — Battles
- [ ] Implement persistent wild encounters and action validation.
- [ ] Add battle history and timeout handling.
- [ ] Add duel invitation, consent, turn synchronization and cancellation.
- [ ] Test replay, simultaneous actions and reward duplication.
Acceptance — two test users finish a duel without double rewards.

### Phase 6 — Community progression
- [ ] Implement opt-in chat XP and anti-spam limits.
- [ ] Add weekly/monthly/yearly rewards, quests and shop.
- [ ] Add leaderboards, privacy settings and moderation controls.
- [ ] Design element trials and unlock rules.
Acceptance — abusive repeat requests do not create extra rewards.

### Phase 7 — Release
- [ ] Deploy staging frontend, API and bot with separate secrets.
- [ ] Add health checks, structured logs, monitoring and backups.
- [ ] Test restoration, bot reconnect, OAuth expiry and database failure.
- [ ] Review privacy notice, data deletion and Discord platform requirements.
- [ ] Run a small invited beta before public command registration.
Acceptance — documented rollback and restore have been tested.

## 13. Verification matrix

Unit tests cover level thresholds, element matching, deterministic period boundaries and battle resolution. Integration tests cover authenticated access, ownership, unique claims, transaction rollback and concurrency. Browser tests cover sign-in, onboarding, navigation, reload and expired sessions. Discord tests cover test-guild registration, button ownership, invitation expiry, reconnects and rate limits. Security tests cover forged identities, cross-user access, replay, signature failure, secret leakage and injection. Load tests measure database contention and command latency with realistic limits.

## 14. Open design decisions

Confirm final companion names and art, the element advantage matrix, level curve, whether companions affect combat, ranked rules, cross-server identity and notification preferences. The initial values in this plan are proposals. No implementation or hosting purchase is implied. Start with Phase 1 and Phase 2 before introducing public rewards or multiplayer.
