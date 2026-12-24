export const regions = Object.freeze({
  water: {
    name: "Aquamarine",
    places: ["Tide Harbor", "Pearl Garden", "Current Dojo"],
    cities: ["Pearlwatch", "Coralhaven", "Tideport"],
    resource: "tide_crystal",
    guardian: "Abyssal Leviathan",
  },
  fire: {
    name: "Flamecrest",
    places: ["Ember Brazier", "Ash Garden", "Cinder Dojo"],
    cities: ["Ashfall", "Molten Gate", "Emberreach"],
    resource: "ember_core",
    guardian: "Infernal Phoenix",
  },
  grass: {
    name: "Verdantia",
    places: ["Verdant Garden", "Root Grove", "Willow Dojo"],
    cities: ["Fernhaven", "Mossvale", "Willowreach"],
    resource: "verdant_sprig",
    guardian: "Verdant Worldtreant",
  },
  electric: {
    name: "Stormspire",
    places: ["Thunder Pillar", "Storm Terrace", "Volt Dojo"],
    cities: ["Boltwatch", "Thunderport", "Arcspire"],
    resource: "storm_charge",
    guardian: "Celestial Raiju",
  },
  ice: {
    name: "Frostheim",
    places: ["Frost Spring", "Glacier Pass", "Crystal Dojo"],
    cities: ["Snowhaven", "Glacierhold", "Rimewatch"],
    resource: "frost_crystal",
    guardian: "Glacial Cryodrake",
  },
  rock: {
    name: "Stonehaven",
    places: ["Stone Altar", "Quarry Gate", "Granite Dojo"],
    cities: ["Slateford", "Boulderreach", "Peakwatch"],
    resource: "stone_ore",
    guardian: "Primordial Behemoth",
  },
  flying: {
    name: "Cloudspire",
    places: ["Wind Arch", "Cloud Bridge", "Sky Dojo"],
    cities: ["Galehaven", "Aetherport", "Cloudrest"],
    resource: "wind_feather",
    guardian: "Astral Roc",
  },
  steel: {
    name: "Ironhold",
    places: ["Iron Forge", "Anvil Court", "Steel Dojo"],
    cities: ["Ironward", "Forgegate", "Alloyreach"],
    resource: "steel_ore",
    guardian: "Titanforge Wyrm",
  },
});
export const legendary = Object.freeze({
  fairy: {
    name: "Heaven",
    places: ["Moon Garden", "Crystal Court", "Fairy Sanctuary"],
    guardian: "Moonveil Seraph",
  },
  dark: {
    name: "Underworld",
    places: ["Shadow Gate", "Obsidian Path", "Eclipse Sanctum"],
    guardian: "Eclipse Revenant",
  },
  dragon: {
    name: "Dragon Ruins",
    places: [
      "Dragon Shrine",
      "Old Temple",
      "Healing Falls",
      "Verdant Garden",
      "Ember Brazier",
      "Stone Altar",
      "Iron Forge",
      "Thunder Pillar",
      "Frost Spring",
      "Wind Arch",
    ],
    guardian: "Mythical Dragon",
  },
});
export const elements = Object.keys(regions);
export const allRegions = { ...regions, ...legendary };
export const slug = (name) => name.toLowerCase().replaceAll(" ", "_");
export function placesFor(region) {
  const r = Object.hasOwn(allRegions, region) ? allRegions[region] : null;
  if (!r) return [];
  return [...r.places, ...(r.cities ?? [])].map((name, i) => ({
    id: (region === "dragon" ? "dragon_ruins" : region) + "_" + slug(name),
    name,
    kind: i >= r.places.length ? "city" : "landmark",
  }));
}
export function findPlace(id) {
  for (const region of Object.keys(allRegions)) {
    const place = placesFor(region).find((p) => p.id === id);
    if (place) return { ...place, region };
  }
  return null;
}
export const relic = (element) => element + "_guardian_relic";
export const worldItems = {
  tide_crystal: ["Tide Crystal", "Material from Aquamarine."],
  ember_core: ["Ember Core", "Fire material from Flamecrest."],
  verdant_sprig: ["Verdant Sprig", "A healing plant from Verdantia."],
  storm_charge: ["Storm Charge", "Charged material from Stormspire."],
  frost_crystal: ["Frost Crystal", "Ice material from Frostheim."],
  stone_ore: ["Stone Ore", "Raw ore for forging."],
  wind_feather: ["Wind Feather", "Wind material from Cloudspire."],
  steel_ore: ["Steel Ore", "Metal material from Ironhold."],
  molten_alloy: ["Molten Alloy", "Smelted ore ready for shaping."],
  forged_blade: ["Forged Blade", "An unfinished blade."],
  tempered_blade: ["Tempered Blade", "A blade cooled at Healing Falls."],
  samurai_sword: ["Samurai Sword", "A finished sword for the shrine ritual."],
  dragons_tooth: ["Dragon's Tooth", "A sealed relic from the Old Temple."],
  fairy_relic: ["Fairy Relic", "Awarded by the Heaven guardian."],
  dark_relic: ["Dark Relic", "Awarded by the Underworld guardian."],
  dragon_egg: [
    "Mythical Dragon Bond",
    "A permanent bond with the Mythical Dragon.",
  ],
};
for (const element of elements)
  worldItems[relic(element)] = [
    regions[element].guardian + " Relic",
    "Awarded by the " + regions[element].name + " guardian.",
  ];
export const recipes = Object.freeze({
  smelt: {
    place: "dragon_ruins_ember_brazier",
    input: { stone_ore: 2, steel_ore: 1, ember_core: 1 },
    output: "molten_alloy",
  },
  shape: {
    place: "dragon_ruins_iron_forge",
    input: { molten_alloy: 1 },
    output: "forged_blade",
  },
  quench: {
    place: "dragon_ruins_healing_falls",
    input: { forged_blade: 1, tide_crystal: 1 },
    output: "tempered_blade",
  },
  finish: {
    place: "dragon_ruins_iron_forge",
    input: { tempered_blade: 1 },
    output: "samurai_sword",
  },
});
