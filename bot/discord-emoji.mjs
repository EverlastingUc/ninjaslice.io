// NinjaSlice application-owned emojis from the Discord Developer Portal.
// IDs belong to application 1585356313821454439.
export const applicationEmojis = Object.freeze({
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

export function emojiId(name) {
  if (typeof name !== "string") return null;
  const key = name.toLowerCase();
  return Object.hasOwn(applicationEmojis, key) ? applicationEmojis[key] : null;
}

export function emojiText(name) {
  const id = emojiId(name);
  return id ? "<:" + name.toLowerCase() + ":" + id + ">" : "";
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
  return Object.keys(applicationEmojis)
    .map((name) => withEmoji(name, name[0].toUpperCase() + name.slice(1)))
    .join(" · ");
}
