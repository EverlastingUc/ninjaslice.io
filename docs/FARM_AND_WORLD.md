# Farm and world design

## Available farm mechanics

Each player has two plots. Plant a Healing Herb for four hours or a Focus Root for eight hours. Harvest prepares one Field Tonic or Focus Draught respectively and adds it to inventory. Use these supplies in wild battles. Farming grants no direct coins, XP, shards or ranked rating. There is no instant growth or paid acceleration.

The database owns timestamps and inventory. Player locks serialize planting and harvesting. A plot can yield once per planting and inventory is capped at 999 per item. Plot cooldowns persist through account deletion and reset.

## Account controls

/privacy reset confirm:RESET clears XP, coins, inventory and growing crops. It preserves village, unlocked elements, ranked history, reward receipts and quest progress. It is available once every 30 days and requires active battles to finish.

/privacy delete confirm:true permanently removes the account and associated shared battle records. Opponent ratings remain unchanged. Minimal reward receipts, plot cooldowns and account cooldowns remain keyed by Discord ID to discourage repeated claims. Ranked access is blocked for 30 days after deletion. These records are included in account export. This is not a guarantee against alternate-account farming.

## World decisions

The eight normal elements are Water, Fire, Grass, Electric, Ice, Rock, Flying and Steel. Fairy Heaven and Dragon Ruins are special locations. Dark Underworld is a proposed name for the dark location. These three are legendary event locations, outside normal starting villages and shard unlocks. Dragon's Tooth belongs in Dragon Ruins. Event mechanics and legendary unlocks remain future work.

## Profile artwork suggestions

Prepare transparent, simple icons for XP, Ninja Coins, level, rank, rating, wins, losses, village, element shards, guide and fighter. Existing element emoji IDs already cover the equipped element. New icons require application emoji uploads and their IDs before integration.
