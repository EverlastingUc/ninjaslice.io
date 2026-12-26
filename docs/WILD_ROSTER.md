# Wild encounters and art

The current roster and numeric values live in bot/encounters.mjs. Scout battles
start at level 1 and veterans at level 3. The village veteran requires three
wins. New species have a telegraphed charged signature; the following strike
adds the configured bonus. These values are initial tuning and have not been
validated for high-level players.

## Artwork checklist

Create transparent PNG or WebP artwork for each species in the roster.
For each new species, prepare a portrait and an optional signature effect.
The 16 new species are listed below.

| Village | Scout | Veteran |
|---|---|---|
| Aquamarine | Tidefin Drake | Pearlback Turtle |
| Flamecrest | Ashwing Raptor | Magma Hornbeast |
| Verdantia | Mossfang Lynx | Rootshell Tortoise |
| Voltaris | Volt Hare | Thunderback Mantis |
| Frostheim | Rime Fox | Glacier Horn Ram |
| Stonehaven | Slate Burrower | Granite Tusker |
| Cloudspire | Cloudswift Kite | Galecrest Griffin |
| Ironhold | Ironclad Beetle | Alloyfang Basilisk |

Existing species also need artwork: Ember Moth, Fern Sprite, Mist Wolf,
Cinder Scout, Storm Mote and Briar Prowler. For all portraits use a consistent
side-view silhouette and a transparent background. Keep text out of the art.

Additional artwork to commission

- Each element's Fang, Ball, Beam and Slash effect.
- Each guardian's signature move, relic and original/fallen form.
- Mythical Dragon's awakening, Eternal Severance, tooth and rebirth.
- Story chapter scenes, village shrine scenes and Adamant Plates.
- Pet portraits, equipment, healing items and shard variants.

Only existing Fang assets are used by the current battle UI. New creature
portraits and cinematic story art still require assets and rendering integration.

Story art is optional at bot/assets/story/chapter_01.png through chapter_12.png.
The /story command displays the corresponding image when present, and otherwise
shows the chapter text. Initial unlock thresholds use lifetime wins.
