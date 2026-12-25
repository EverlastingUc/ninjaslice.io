// Discord application 1585356313821454439. Names must match the Developer Portal.
export const symbolEmojis = Object.freeze({
  water: "1585985005769719888",
  fire: "1585984997792292964",
  grass: "1585984995321712690",
  rock: "1585985002854682664",
  flying: "1585985008743743681",
  ice: "1585987253967134761",
  electric: "1585985000094826517",
  steel: "1585987251374915735",
  fairy: "1585987246115528754",
  dark: "1585987257033031721",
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

// Element labels share the symbol used for their badges. Dragon has no symbol
// upload yet, so its Fang is the fallback.
export const applicationEmojis = Object.freeze({
  ...symbolEmojis,
  dragon: fangEmojis.dragon,
});

const namedEmojis = Object.freeze({
  ...Object.fromEntries(
    Object.entries(symbolEmojis).map(([name, id]) => [name + "_symbol", id]),
  ),
  ...Object.fromEntries(
    Object.entries(fangEmojis).map(([name, id]) => [name + "_fang", id]),
  ),
  shard: shardEmoji,
});

function resolveName(name) {
  if (typeof name !== "string") return null;
  const key = name.toLowerCase();
  if (Object.hasOwn(namedEmojis, key)) return key;
  if (!Object.hasOwn(applicationEmojis, key)) return null;
  return key === "dragon" ? "dragon_fang" : key + "_symbol";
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

export function emojiPreview() {
  return Object.keys(namedEmojis)
    .map((name) => emojiText(name))
    .join(" ");
}
