// Discord application 1585356313821454439. Names and IDs match the portal.
export const symbolEmojis = Object.freeze({
  water: "1586044667844239361",
  fire: "1586044631777280010",
  grass: "1586044637460562041",
  rock: "1586044651465474181",
  flying: "1586044634583535718",
  ice: "1586044640396579036",
  electric: "1586044623887798342",
  steel: "1586044660034306278",
  fairy: "1586044626387738756",
  dark: "1586044616216543262",
  dragon: "1586044621262430348",
});

export const fangEmojis = Object.freeze({
  water: "1585692064169861150",
  fire: "1585692127818547394",
  grass: "1585692150140510461",
  rock: "1585692175541338152",
  flying: "1585692198157160568",
  ice: "1585692218679623751",
  electric: "1585692262526881893",
  steel: "1585692289848578280",
  fairy: "1585692316600111304",
  dark: "1585692338527801544",
  dragon: "1585692359302189216",
});

export const shardEmoji = "1585987248472465418";
export const itemEmojis = Object.freeze({
  shard_magenta: "1586317595177394216",
  shard_violet: "1586317583202918411",
  shard_ice_blue: "1586317566077567047",
  shard_cyan: "1586317554727653558",
  shard_steel: "1586317542136225936",
  shard_pink: "1586317508024074311",
  shard_stone: "1586317495579574324",
  slash_magenta: "1586317533269458965",
  slash_ice_blue: "1586317525333840024",
  slash_pink: "1586317517318652007",
  slash_steel: "1586317486813347920",
  slash_violet: "1586317484506484897",
  slash_cyan: "1586317478760554618",
  adamant_plate: "1586044609795194960",
  celestial_plume: "1586044612458450984",
  fairy_wing_crystal: "1586044629030146239",
  kirin_horn: "1586044643252903956",
  leviathan_scale: "1586044645857562725",
  phoenix_feathers: "1586044648495911135",
  shadow_soulstone: "1586044654330318958",
  titan_core: "1586044662714605668",
  verdant_antler: "1586044665281515520",
  element_shard: "1586044656821735609",
  dragons_fang: "1585992463607402579",
});

export const applicationEmojis = symbolEmojis;
export const namedEmojis = Object.freeze({
  ...Object.fromEntries(
    Object.entries(symbolEmojis).map(([name, id]) => [name + "_symbol", id]),
  ),
  ...Object.fromEntries(
    Object.entries(fangEmojis).map(([name, id]) => [name + "_fang", id]),
  ),
  shard: shardEmoji,
  ...itemEmojis,
});

// Existing inventory IDs remain unchanged when presenting their relic artwork.
const inventoryIcons = Object.freeze({
  water_guardian_relic: "leviathan_scale",
  fire_guardian_relic: "phoenix_feathers",
  grass_guardian_relic: "verdant_antler",
  electric_guardian_relic: "kirin_horn",
  rock_guardian_relic: "titan_core",
  flying_guardian_relic: "celestial_plume",
  steel_guardian_relic: "adamant_plate",
  fairy_relic: "fairy_wing_crystal",
  dark_relic: "shadow_soulstone",
  dragons_tooth: "dragons_fang",
});

export function itemEmojiName(id) {
  if (typeof id !== "string") return null;
  if (Object.hasOwn(inventoryIcons, id)) return inventoryIcons[id];
  return Object.hasOwn(itemEmojis, id) ? id : null;
}

function resolveName(name) {
  if (typeof name !== "string") return null;
  const key = name.toLowerCase();
  if (Object.hasOwn(namedEmojis, key)) return key;
  if (Object.hasOwn(symbolEmojis, key)) return key + "_symbol";
  return null;
}

export function emojiId(name) {
  const key = resolveName(name);
  return key ? namedEmojis[key] : null;
}

export function emojiText(name) {
  const key = resolveName(name);
  return key ? "<:" + key + ":" + namedEmojis[key] + ">" : "";
}

export function emojiOption(name) {
  const id = emojiId(name);
  return id ? { id } : undefined;
}

export function withEmoji(name, label) {
  const icon = emojiText(name);
  return icon ? icon + " " + label : label;
}

export function emojiPreviewGroups() {
  return [symbolEmojis, fangEmojis, { shard: shardEmoji, ...itemEmojis }].map(
    (group) =>
      Object.keys(group)
        .map((name) =>
          emojiText(
            group === symbolEmojis
              ? name + "_symbol"
              : group === fangEmojis
                ? name + "_fang"
                : name,
          ),
        )
        .join(" "),
  );
}

export function emojiPreview() {
  return emojiPreviewGroups().join(" ");
}
