# NinjaSlice Discord bot setup

## Requirements

- Node.js 22 or newer and npm
- A Discord application and bot
- PostgreSQL database with a role permitted to create the bot tables

The bot runs independently of the website. It uses PostgreSQL as the authority for profiles, rewards and battles. The static browser prototype remains separate.

## Configure

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications). Add a bot and obtain its token. Keep the token private.
2. Configure installation for your test server with the bot and applications.commands scopes. Grant only the channel permissions needed to send replies.
3. Create a PostgreSQL database, or use a Supabase project. Obtain a server-side connection string from the provider. Use the provider's TLS instructions.
4. Copy .env.example to .env locally. Fill in DATABASE_URL, DISCORD_BOT_TOKEN, DISCORD_APPLICATION_ID and DISCORD_GUILD_ID. Never commit .env. Rotate any token exposed in logs or chat.

## Run

~~~sh
npm ci
npm run db:migrate
npm run bot:register
npm run bot
~~~

The migration creates the initial schema and enables row-level security. Run it with the database owner or an appropriately authorized migration role. The bot connection needs access to these tables. For future schema changes, add versioned migrations and back up the database first.

Registration targets DISCORD_GUILD_ID. For deliberate global registration, remove that variable and run npm run bot:register -- --global. Global propagation can take time.

## Commands

| Command | Behavior |
|---|---|
| /start | Choose a permanent village, guide and fighter |
| /profile | View your saved profile |
| /quests | View current quest progress and rewards status |
| /quest claim id | Claim a completed quest for XP, coins and an item |
| /inventory | View earned items and quantities |
| /ranked join | Enter the global ranked queue |
| /ranked status | View rating, queue or active duel |
| /ranked cancel | Leave the queue |
| /leaderboard | View the top ranked players |
| /shop | View consumables and prices |
| /buy item quantity | Purchase consumables using Ninja Coins |
| /use item | Consume an item during an active wild battle |
| /help | List commands |
| /village | List the four starting villages |
| /rewards | Explain reward periods |
| /daily, /weekly, /monthly, /yearly | Claim a reward once per UTC period |
| /wild | Start a private wild battle |
| /battle user | Invite another registered player to a public duel |

Use Attack, Skill, Guard and Focus buttons during battles. Duels require the target to accept. Invitations and battles expire after ten minutes. Stale actions and other users' actions are rejected. The initial bot uses basic combat rules and proposed reward values.

## Optional chat XP

A member with Manage Server permission can run /chatxp action:Enable, Disable or Status. It is off by default in each server. Registered players earn 2 XP per eligible recent human message, at most once per 60 seconds and 20 times per UTC day per server. Bots, webhooks and system messages are excluded. The bot stores message IDs for deduplication and does not store or inspect message content for XP. Inform members before enabling it.

The bot requests Guilds and GuildMessages gateway intents. Message Content intent is not required for this feature. After updating an existing installation, run npm run db:migrate, then npm run bot:register and restart the bot.

## Quests and inventory

First Steps rewards onboarding. Wild Apprentice and Friendly Rival track wins. Daily Hunter resets at UTC midnight and requires three wild wins. Steady Progress tracks a daily reward claim. Claim rewards with /quest claim id. Items are persistent collectibles for now. Quest progress starts from events recorded after this update, except First Steps, which is available to existing profiles.

Run npm run db:migrate and npm run bot:register, then restart the bot after updating. ## Shop and consumables

Field Tonic costs 15 coins and restores up to 20 HP. Focus Draught costs 20 coins and restores up to 10 energy. A purchase accepts 1–20 units, with a stack limit of 999. Using an item costs a wild battle turn and the enemy retaliates. Items cannot be used in duels or when the relevant stat is full. Quest trophies remain collectibles. Purchases and consumption are recorded in the item event log.

Run npm run db:migrate and npm run bot:register, then restart the bot after updating.

## Ranked play

Joining the queue opts into a global ranked duel and the public rating leaderboard. The first queued player uses /ranked status to open the match. Refresh status to see the opponent's latest turn. Queue entries expire after ten minutes. The matching window starts at 200 rating points and widens by 50 per minute up to 500, using both players' windows.

Players start at 1000 rating. The first five results are provisional. Elo uses K=32 with a 100-point floor. A winner can gain points when the loser is at the floor. A pair can complete two ranked matches in a rolling 24-hour period. A match expires ten minutes after creation. If at least one move occurred, the player whose turn it is forfeits. Matches with no moves expire without rating changes. The bot checks expired matches every 30 seconds while running.

Run npm run db:migrate and npm run bot:register, then restart the bot after updating. Live Discord and networked PostgreSQL verification remain necessary.

## Element trials

Use /element status to view your starting element, unlocked elements and active trial. At level 3 (200 XP), /element trial starts an additional element's trial. Water requires three guarded hits, Fire requires defeating the warden, Electric requires a win within four turns, and Grass requires recovery before defeating the sentinel.

Trials expire after 15 minutes. Use /element abandon to stop a trial or /element status to resume its buttons. Failed trials can be retried. Unlocks are permanent and the starting village never changes. /element equip selects an unlocked element for future battles. Elemental effects apply to future battles. The base skill damage and 10-energy cost are shared across elements.

Run npm run db:migrate and npm run bot:register, then restart the bot after updating.

## Elemental combat effects

Water grants a 4-point shield for the next direct hit. Guard reduces damage first, then the shield absorbs up to 4. Shields refresh without stacking. Fire burns for 3 HP at the start of each of the target's next two turns. Burn refreshes without stacking and can defeat a target before it acts. Electric charges the next attack or skill for 4 bonus damage. Grass restores up to 5 HP after a skill hit, capped at 100.

Effects are stored in the battle snapshot and apply to wild, unranked and ranked battles. Existing battles without an element snapshot retain their previous neutral skills. Wild enemies can be defeated by burn during an item turn, which settles rewards normally.

Run node scripts/balance-elements.mjs for deterministic pairwise simulations. Each pairing uses 400 matches with alternating initiative and a fixed skill-then-attack policy. This checks a narrow policy and does not establish competitive balance for human play.

## Verify

~~~sh
npm run check
~~~

The database integration test is skipped unless PG_TEST_DATABASE_URL points to a disposable PostgreSQL database with permission to create and drop test schemas. Never point the test variable at production. The test creates a random schema and removes it on completion.

Live Discord login and a hosted database require your own credentials and network access. The repository does not include those secrets.
