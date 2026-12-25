# Solo Mythical Dragon

Every player fights their own Mythical Dragon. There is no shared boss HP, team queue, or cooperative reward. One player's actions never change another player's encounter.

## Requirements

Set NINJA_EVENT_ADMIN_ID in the private .env to the authorized Discord user ID. Only that ID can use /dragon-spawn and /dragon-stop. Use /dragon-spawn hours:1 to open the event globally for the bot, and /dragon-status to check it. The duration defaults to one hour. /dragon-stop closes it early. The existing /world event owner command can also manage the Dragon event. Each player needs Kage rank, a Samurai Sword, all eight normal guardian relics, Fairy Relic, Dark Relic and Dragon's Tooth. Bring at least five Field Tonics and two Focus Draughts.

Travel to dragon_ruins_dragon_shrine with /world travel, then use /world challenge element:dragon. The boss is Mythical rarity, level 100,000 and has 100,000 HP. Sword, Strike, Guard, Focus, Field Tonic and Focus Draught are available through buttons. Each player can resume their own encounter with /world battle or abandon it with /world abandon.

Victory grants the player's Mythical Dragon Bond and unlocks the Dragon element. The event must remain open during the fight. After it closes, players can abandon their unfinished encounter with /world abandon.

## Migration and testing

Migration 016 retires previously active shared raids. Historical records and rewards already granted are retained. Old shared raid buttons no longer perform actions. Run npm run db:migrate, npm run bot:register and restart the bot.

Run npm run check. PostgreSQL integration tests require PG_TEST_DATABASE_URL pointing at a disposable database. The integration test verifies that two players have independent Dragon HP and turns.

## Operations

Use /battle-resume for unexpired regular battles and /ranked status for ranked battles. Database transaction retries cover explicit serialization failures and deadlocks. Run npm run economy:audit for read-only ledger and suspicious ranked-pattern reports. Run node scripts/balance-elements.mjs 25 1729 for seeded elemental simulations. Review audit flags manually.
