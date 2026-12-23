# NinjaSlice.io — Naming Registry

Version 1.0 • 23 December 2026

## 1. Purpose and decisions

A proposed naming catalog for the NinjaSlice RPG, website and Discord bot. Names should be pronounceable, easy to search and consistent across UI, commands and game data. The earlier plan established four starting elements and suggested the village names below. Most attack names, enemies, items, titles and locations in this file are new proposals for review. They have not been implemented in the repository.

Use a stable lowercase ID in code and a display name in the interface. Keep IDs unchanged when display names change. Example: water_tidal_edge displays as Tidal Edge. IDs are unique within their registry. Validate references in tests. Reserve slash commands for actions and use nouns for collections.

## 2. Starting villages

| ID | Display name | Element | Identity | Proposed landmark |
|---|---|---|---|---|
| aquamarine | Aquamarine | Water | Control, movement and defense | Tidegate Harbor |
| flamecrest | Flamecrest | Fire | Pressure and bursts | Emberwatch Citadel |
| voltaris | Voltaris | Electric | Speed and precision | Stormspire Tower |
| verdantia | Verdantia | Grass | Recovery and endurance | Rootveil Sanctuary |

Village names were suggested in the earlier discussion. Landmarks and themes are proposed. Each player chooses one permanent starting element at onboarding. Additional elements may be earned through separate trials. The starting village remains unchanged.

### Local places

| Village | Place names and purposes |
|---|---|
| Aquamarine | Tidegate Harbor (arrival), Pearl Court (duels), Mistwater Grotto (PvE), Current Market (shop) |
| Flamecrest | Emberwatch Citadel (arrival), Cinder Ring (duels), Ashfall Pass (PvE), Forge Bazaar (shop) |
| Voltaris | Stormspire Tower (arrival), Spark Circuit (duels), Thunderstep Ridge (PvE), Coil Exchange (shop) |
| Verdantia | Rootveil Sanctuary (arrival), Willow Arena (duels), Mosswood Trail (PvE), Fern Market (shop) |

## 3. Starter companions

The prototype uses these names. Their biographies and abilities remain proposals. Companions should initially provide flavor and guidance until competitive balance is tested.

| Role | Name | Personality | Suggested function |
|---|---|---|---|
| Female guide | Aiko | Calm strategist | Explain turn order |
| Female guide | Mira | Curious explorer | Introduce quests |
| Female guide | Sora | Direct mentor | Explain rewards |
| Male fighter | Ren | Patient defender | Demonstrate guard |
| Male fighter | Kai | Quick learner | Demonstrate attack |
| Male fighter | Hayato | Steady challenger | Introduce duels |

Choose one guide and one fighter from three options each. Give portraits original artwork and meaningful alternative text.

## 4. Attack naming and mechanics

All effects are proposals. Damage values are initial test values, measured as base damage before defenses. Cooldown is the number of following turns during which a move cannot be used. Avoid unavoidable stun loops. Every move needs an explicit effect, cost, target and cooldown before release.

| ID | Display name | Element | Base damage | Cooldown | Effect |
|---|---|---|---:|---:|---|
| neutral_quick_strike | Quick Strike | Neutral | 12 | 0 | Basic single-target attack |
| neutral_guard | Guard | Neutral | 0 | 0 | Reduce next incoming hit by 40% |
| neutral_focus | Focus | Neutral | 0 | 3 | Restore 10 energy |
| neutral_piercing_cut | Piercing Cut | Neutral | 16 | 2 | Ignore 20% of armor |
| water_tidal_edge | Tidal Edge | Water | 17 | 2 | Apply Wet for two turns |
| water_mist_guard | Mist Guard | Water | 0 | 3 | Shield for 18 HP |
| water_current_step | Current Step | Water | 0 | 3 | Improve evasion for one turn |
| water_undertow | Undertow | Water | 21 | 4 | Reduce target speed for two turns |
| water_moon_torrent | Moon Torrent | Water | 28 | 5 | Consume Wet for 5 bonus damage |
| fire_ember_slash | Ember Slash | Fire | 17 | 2 | Apply Burn for two turns |
| fire_cinder_guard | Cinder Guard | Fire | 0 | 3 | Shield for 16 HP |
| fire_flare_step | Flare Step | Fire | 0 | 3 | Increase speed for one turn |
| fire_blazing_arc | Blazing Arc | Fire | 22 | 4 | Higher direct damage |
| fire_solar_rend | Solar Rend | Fire | 28 | 5 | Consume Burn for 5 bonus damage |
| electric_arc_fang | Arc Fang | Electric | 17 | 2 | Apply Charged for two turns |
| electric_static_veil | Static Veil | Electric | 0 | 3 | Shield for 15 HP |
| electric_flash_step | Flash Step | Electric | 0 | 3 | Increase speed for one turn |
| electric_thunder_pulse | Thunder Pulse | Electric | 21 | 4 | Apply slow for one turn |
| electric_storm_break | Storm Break | Electric | 28 | 5 | Consume Charged for 5 bonus damage |
| grass_thorn_edge | Thorn Edge | Grass | 17 | 2 | Apply Thorn Mark for two turns |
| grass_root_guard | Root Guard | Grass | 0 | 3 | Shield for 18 HP |
| grass_verdant_bloom | Verdant Bloom | Grass | 0 | 4 | Heal 15 HP, capped at maximum |
| grass_briar_bind | Briar Bind | Grass | 19 | 4 | Reduce target speed for two turns |
| grass_wild_crown | Wild Crown | Grass | 27 | 5 | Consume Thorn Mark for 5 bonus damage |

### Move rules

Use 100 starting HP and 30 starting energy as test settings. Basic attacks and Guard cost zero energy. Proposed elemental moves cost 8 energy, ultimate moves cost 15, and Focus restores 10. Clamp healing and shield values. Define shield stacking, status expiry and speed ordering explicitly in the combat engine. Burn deals 2 damage at the end of each affected turn. Wet, Charged and Thorn Mark enable their respective finishers and expire without direct damage. Evasion needs a bounded probability and deterministic test randomness. Validate all actions server-side.

For initial testing, let Water emphasize shielding, Fire damage over time, Electric speed and Grass recovery. Avoid hard elemental immunity. Test equal-level matchups before ranked play.

## 5. Wild enemies

| ID | Name | Region | Suggested behavior |
|---|---|---|---|
| mistfin_skirmisher | Mistfin Skirmisher | Aquamarine | Fast basic attack |
| pearlback_guard | Pearlback Guard | Aquamarine | Guards before attacking |
| tideglass_wisp | Tideglass Wisp | Aquamarine | Applies Wet |
| cinder_scout | Cinder Scout | Flamecrest | Applies Burn |
| ashbound_ronin | Ashbound Ronin | Flamecrest | Uses Guard and heavy attacks |
| ember_moth | Ember Moth | Flamecrest | Fast low-damage strikes |
| spark_runner | Spark Runner | Voltaris | Prioritizes speed |
| coil_sentinel | Coil Sentinel | Voltaris | Shields periodically |
| storm_mote | Storm Mote | Voltaris | Applies Charged |
| briar_prowler | Briar Prowler | Verdantia | Applies Thorn Mark |
| mossward_keeper | Mossward Keeper | Verdantia | Heals within limits |
| fern_wisp | Fern Wisp | Verdantia | Uses defensive turns |

### Encounter ranks

Use Novice, Scout, Veteran, Elite and Warden as proposed encounter tiers. Assign each enemy a level range and reward table in data. Higher tiers should have readable patterns and a tested difficulty budget. Keep rare encounter rates visible if rewards depend on them.

## 6. Trials and unlocks

| Element | Trial name | Proposed unlock objective |
|---|---|---|
| Water | Trial of the Still Tide | Complete three defensive encounters |
| Fire | Trial of the Ember Crown | Defeat the Cinder Warden in a fixed encounter |
| Electric | Trial of the Storm Circuit | Complete a speed-based training sequence |
| Grass | Trial of the Rootbound Path | Finish a recovery-focused encounter |

These apply to additional elements only. Specify level requirements, eligibility, retry rules and a one-time unlock transaction before implementation. A trial never changes the permanent starting element.

## 7. Items and currency

Currency display name is Ninja Coins, code ID ninja_coins. XP is progression, not a spendable currency. No cash value is planned.

| ID | Name | Type | Proposed use |
|---|---|---|---|
| field_tonic | Field Tonic | Consumable | Restore 20 HP outside combat |
| focus_draught | Focus Draught | Consumable | Restore 10 energy in allowed encounters |
| guard_seal | Guard Seal | Consumable | Temporary shield in PvE |
| training_scroll | Training Scroll | Quest item | Unlock a tutorial quest |
| tide_fragment | Tide Fragment | Material | Water trial objective |
| ember_fragment | Ember Fragment | Material | Fire trial objective |
| storm_fragment | Storm Fragment | Material | Electric trial objective |
| root_fragment | Root Fragment | Material | Grass trial objective |
| village_banner | Village Banner | Cosmetic | Profile decoration |
| warden_emblem | Warden Emblem | Cosmetic | Earned trial badge |

Prices, drop rates and availability remain open. Keep competitive consumables disabled in ranked duels until fair rules exist.

## 8. Quests and rewards

| ID | Display name | Objective |
|---|---|---|
| first_steps | First Steps | Finish onboarding |
| wild_apprentice | Wild Apprentice | Win one wild encounter |
| village_rookie | Village Rookie | Complete three village encounters |
| friendly_rival | Friendly Rival | Finish an accepted unranked duel |
| steady_progress | Steady Progress | Claim a daily reward |
| element_seeker | Element Seeker | Complete one additional element trial |

Reward categories use Daily Supply, Weekly Cache, Monthly Reserve and Yearly Tribute as display names. Commands remain /daily, /weekly, /monthly and /yearly. Apply UTC calendar periods and unique claim records. Each reward amount comes from server configuration.

## 9. Ranks and modes

Proposed competitive ranks in ascending order are Initiate, Genin, Chunin, Jonin, Elite Jonin and Kage. These are game labels. Use original art and avoid representing them as official franchise content. Rank thresholds and rating rules remain undecided. Keep level separate from competitive rating.

| Mode ID | Display name | Purpose |
|---|---|---|
| wild | Wild Battle | Solo PvE encounter |
| duel | Ninja Duel | Accepted player challenge |
| ranked | Ranked Duel | Rated matchmaking after placement |
| trial | Element Trial | Earn an additional element |
| explore | Village Exploration | Choose a location and encounter |
| training | Training Hall | Learn combat without ranked rewards |

## 10. Interface and Discord labels

Website navigation uses Dashboard, Play, Villages, Inventory, Quests, Rankings, Profile and Settings. Use Create Profile for onboarding, Confirm Village for the permanent choice, and Start Battle only after mode selection.

Discord commands remain /start, /help, /profile, /wild, /battle, /daily, /weekly, /monthly, /yearly, /inventory, /quests, /village and /element. Additional commands are planned in the engineering worklist. Use short labels such as Attack, Guard, Focus, Accept Duel, Decline and Retreat. Buttons must verify ownership and expiry.

## 11. Data integration

Suggested files are packages/domain/src/villages.ts, companions.ts, moves.ts, enemies.ts, items.ts, quests.ts and ranks.ts. Keep the registry shared between website, API and Discord bot. Include ID, displayName, description, version and appropriate typed fields. Store references by ID. Add tests for duplicate IDs, missing references, invalid cooldowns and unrecognized elements. Preserve retired IDs for historical battle logs. Update display names through migrations or compatible data releases.

## 12. Review checklist

- [ ] Confirm village names and character names.
- [ ] Review pronunciation, cultural context and spelling.
- [ ] Check names for conflicting existing game brands before public release.
- [ ] Approve original portraits, descriptions and item artwork.
- [ ] Decide starting moves, unlock requirements and balance values.
- [ ] Implement shared registries and validation.
- [ ] Test the UI and Discord command labels at small screen sizes.
- [ ] Run combat simulations before enabling ranked play.

This catalog is an original design proposal. No trademark clearance, implementation or deployment is claimed.
