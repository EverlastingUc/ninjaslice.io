# NinjaSlice.io

## Discord bot first

The independent Discord RPG bot supports onboarding, profiles, periodic rewards, wild battles, player duels and opt-in chat XP. See [Discord bot setup](docs/DISCORD_BOT_SETUP.md) for PostgreSQL, credentials and registration instructions.

~~~sh
npm ci
npm run db:migrate
npm run bot:register
npm run bot
~~~

Copy .env.example to .env and configure it before running these commands. Live Discord and hosted database verification require your credentials.

A browser RPG prototype for NinjaSlice, a planned multiplayer gaming and Discord RPG platform.

## Development

Use Node.js 22 or newer and npm.

~~~sh
npm ci
npm run dev
~~~

Open http://127.0.0.1:8000. Set PORT to change the local development port. The server serves only the prototype assets.

## Checks and build

~~~sh
npm run check
npm run build
~~~

The check command runs TypeScript checks, ESLint, Prettier verification, the build and Node tests. Build output is in dist/. The compiled TypeScript modules and declarations are under dist/modules/. The static browser prototype remains in the root and is copied to dist/ during build.

## Prototype features

- Local player creation, village and companion selection.
- Simulated wild battles, XP, levels and wins.
- Local periodic XP rewards and player profile.
- Browser storage for one local profile. Clearing site data removes progress.

## Structure

- index.html, styles.css, app.js: existing static prototype.
- src/: typed modules introduced incrementally.
- scripts/: local server and build helpers.
- tests/: Node test runner tests for typed rules and prototype behavior.
- docs/: engineering worklist and proposed naming registry.
- AGENTS.md: development workflow and phase status.

The progression module currently mirrors the prototype level curve for future integration. The browser prototype still uses its existing JavaScript logic.

## Planned integrations

Website authentication and integration with bot profiles, additional element unlocks and ranked matchmaking remain planned. The Discord bot uses PostgreSQL for its own persistent profiles and battles. Local profiles are not authenticated accounts. Never commit credentials; .env.example lists future configuration names.
