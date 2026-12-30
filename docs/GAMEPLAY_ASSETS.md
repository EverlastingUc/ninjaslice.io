# Starter, encounter and sound integration

## Onboarding

/start asks for a name and one of four villages. The village assigns the
starter automatically. Professor Jave and Professor Marie introduce themselves,
then the player can press Continue through three private tutorial scenes.

| Village    | Stage 1 | Stage 2   | Stage 3  | Transformation   |
| ---------- | ------- | --------- | -------- | ---------------- |
| Aquamarine | Tidali  | Aquarion  | Tidalisk | Monster Tidalisk |
| Flamecrest | Pyroo   | Emberlynx | Pyrolynx | Monster Pyrolynx |
| Verdantia  | Verdili | Mossclaw  | Verdanox | Monster Verdanox |
| Voltaris   | Volti   | Sparkhorn | Voltaris | Monster Voltaris |

The current draft unlocks stages at levels 1, 16 and 36. At level 100 use
/starter transform or /starter revert. The active form gives a 10% attack
multiplier in regular and ranked battles. Maximum player HP remains level-based.
These thresholds and the multiplier are provisional tuning values.

## Art handoff

Place transparent PNGs in bot/assets/starters/ using these filenames:
water_stage_1.png, water_stage_2.png, water_stage_3.png, water_monster.png.
Repeat for fire, grass and electric. /starter displays the current image when
present. For wild portraits use bot/assets/wild/<id>.png. The battle embed
adds the portrait as a thumbnail if the file exists. Missing artwork does not
block play. Story chapter images remain at bot/assets/story/chapter_01.png
through chapter_12.png.

New wild IDs

- Normal: nibblet, bumblepuff, pebbit, bristlekit
- Water: bubblefin, reefclaw
- Fire: cinderkit, ashhorn
- Grass: mossbit, vinehopper
- Electric: zaplet, coilbug
- Ice: frostowl, rimefox
- Rock: pebblimp, cragoon
- Flying: zephwing, gustbat
- Steel: rivetling, ironmutt

The new pool uses a provisional 60% Normal and 40% local elemental split.
The old 22 species remain available through /explore for compatibility.
Wild encounters follow the player's world location. A selected elemental
species requires travel to its region. Legendary encounters remain separate.

## Sound

The 18 original procedural WAV effects live in bot/assets/sounds/. Use /sound
and select a cue to receive a playable attachment. Discord does not autoplay
attachments in embeds. No voice channel or background audio connection is made.
Regenerate the deterministic effects with node scripts/generate-sfx.mjs.

## Validation and balance

New battles snapshot player level and starter transformation. Wild enemies
scale to the player's level above the early game. Regular and ranked attack
damage scales with the HP curve above level 3. Older battle snapshots retain
their previous damage rules. Guardian battles use their separate existing
rules and need further high-level playtesting. Sound cues are opt-in, not
automatically played on every turn. Live Discord rendering and listening
should be verified after restarting and registering commands.
