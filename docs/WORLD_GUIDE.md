# World guide

## Exploration

Use /world map to list regions. Use /world map with a region to see location IDs, then /world travel with an ID. Travel changes your current location. Starting village and current location are separate. Travel is available immediately for normal regions. Heaven and Underworld require an open event. Dragon Ruins can be visited for materials, while its sealed temple and shrine require the Dragon event.

## Normal villages

| Element | Village | Landmarks | Cities | Guardian |
| --- | --- | --- | --- | --- |
| water | Aquamarine | Tide Harbor, Pearl Garden, Current Dojo | Pearlwatch, Coralhaven, Tideport | Abyssal Leviathan |
| fire | Flamecrest | Ember Brazier, Ash Garden, Cinder Dojo | Ashfall, Molten Gate, Emberreach | Infernal Phoenix |
| grass | Verdantia | Verdant Garden, Root Grove, Willow Dojo | Fernhaven, Mossvale, Willowreach | Verdant Worldtreant |
| electric | Stormspire | Thunder Pillar, Storm Terrace, Volt Dojo | Boltwatch, Thunderport, Arcspire | Celestial Raiju |
| ice | Frostheim | Frost Spring, Glacier Pass, Crystal Dojo | Snowhaven, Glacierhold, Rimewatch | Glacial Cryodrake |
| rock | Stonehaven | Stone Altar, Quarry Gate, Granite Dojo | Slateford, Boulderreach, Peakwatch | Primordial Behemoth |
| flying | Cloudspire | Wind Arch, Cloud Bridge, Sky Dojo | Galehaven, Aetherport, Cloudrest | Astral Roc |
| steel | Ironhold | Iron Forge, Anvil Court, Steel Dojo | Ironward, Forgegate, Alloyreach | Titanforge Wyrm |

The third landmark in each normal village is its guardian arena. Use /world challenge with its element after travelling there. Each guardian grants its unique relic once. /world gather gives the regional material, with a one-hour cooldown per region.

## Legendary locations

| Location | Landmarks | Guardian |
| --- | --- | --- |
| Heaven | Moon Garden, Crystal Court, Fairy Sanctuary | Moonveil Seraph |
| Underworld | Shadow Gate, Obsidian Path, Eclipse Sanctum | Eclipse Revenant |
| Dragon Ruins | Dragon Shrine, Old Temple, Healing Falls, Verdant Garden, Ember Brazier, Stone Altar, Iron Forge, Thunder Pillar, Frost Spring, Wind Arch | Mythical Dragon |

Heaven and Underworld guardians grant Fairy Relic and Dark Relic and unlock their respective elements. Their events must be open. The event owner can use /world event with an element and duration in hours. Set NINJA_EVENT_ADMIN_ID in the private .env to the owner's Discord user ID. A duration of 0 closes an event. Events default to closed.

## Dragon ritual

1. Open the Dragon event as the configured owner. Visit dragon_ruins_old_temple and use /world gather to claim Dragon's Tooth.
2. Obtain all eight normal guardian relics and the Fairy and Dark relics during their events.
3. Forge a Samurai Sword using the steps below. Bring at least five Field Tonics and two Focus Draughts. Reach Kage rank through ranked battles.
4. Travel to dragon_ruins_dragon_shrine and use /world challenge element:dragon. The Mythical Dragon is level 100,000 with 100,000 battle HP. Its shrine has eight elemental pillars and two central positions associated with Fairy and Dark relics.
5. Use the battle buttons. Sword consumes energy. Focus restores energy. Tonics and draughts consume inventory. Guard reduces incoming damage. /world battle resumes the current fight and /world abandon ends it.
6. Victory grants a permanent Mythical Dragon Bond and unlocks the Dragon element. Use /world pet equipped:true to equip the pet for a small starting energy bonus in wild battles. Equip the element with /element equip. The event must remain open during the fight.

## Forging

| Step | Location ID | Inputs | Output |
| --- | --- | --- | --- |
| smelt | `dragon_ruins_ember_brazier` | 2 × Stone Ore, 1 × Steel Ore, 1 × Ember Core | Molten Alloy |
| shape | `dragon_ruins_iron_forge` | 1 × Molten Alloy | Forged Blade |
| quench | `dragon_ruins_healing_falls` | 1 × Forged Blade, 1 × Tide Crystal | Tempered Blade |
| finish | `dragon_ruins_iron_forge` | 1 × Tempered Blade | Samurai Sword |

Use /world forge with the step at its required location. Gather materials from the corresponding village or Dragon Ruins landmark. Healing Falls also supplies Tide Crystal. Gathering has a per-location cooldown in Dragon Ruins.

## World items

| Item | Use |
| --- | --- |
| Tide Crystal | Material from Aquamarine. |
| Ember Core | Fire material from Flamecrest. |
| Verdant Sprig | A healing plant from Verdantia. |
| Storm Charge | Charged material from Stormspire. |
| Frost Crystal | Ice material from Frostheim. |
| Stone Ore | Raw ore for forging. |
| Wind Feather | Wind material from Cloudspire. |
| Steel Ore | Metal material from Ironhold. |
| Molten Alloy | Smelted ore ready for shaping. |
| Forged Blade | An unfinished blade. |
| Tempered Blade | A blade cooled at Healing Falls. |
| Samurai Sword | A finished sword for the shrine ritual. |
| Dragon's Tooth | A sealed relic from the Old Temple. |
| Fairy Relic | Awarded by the Heaven guardian. |
| Dark Relic | Awarded by the Underworld guardian. |
| Mythical Dragon Bond | A permanent bond with the Mythical Dragon. |
| Abyssal Leviathan Relic | Awarded by the Aquamarine guardian. |
| Infernal Phoenix Relic | Awarded by the Flamecrest guardian. |
| Verdant Worldtreant Relic | Awarded by the Verdantia guardian. |
| Celestial Raiju Relic | Awarded by the Stormspire guardian. |
| Glacial Cryodrake Relic | Awarded by the Frostheim guardian. |
| Primordial Behemoth Relic | Awarded by the Stonehaven guardian. |
| Astral Roc Relic | Awarded by the Cloudspire guardian. |
| Titanforge Wyrm Relic | Awarded by the Ironhold guardian. |

## Artwork

Use /fang with an element to display its supplied artwork. Fang attacks also show the matching artwork in the battle embed. New battles use Fang, Ball, Beam and three normal moves per element, unlocked by level. Existing battles retain their original move rules. Artwork is stored in bot/assets/fangs.

## Local verification

Run npm ci, npm run db:migrate, npm run bot:register and npm run bot with your private environment configured. Use /world map, /world travel and /fang in a test server. npm run check runs the standard checks. PostgreSQL integration tests require PG_TEST_DATABASE_URL pointing to a disposable database.
