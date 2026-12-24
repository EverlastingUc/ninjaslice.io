import { validBackground } from "./profile-backgrounds.mjs";
export const profileTitles = [
  "Shinobi",
  "Wave Sentinel",
  "Flame Keeper",
  "Storm Runner",
  "Forest Warden",
];
export const profileColors = {
  ocean: 0x269bea,
  ember: 0xf27732,
  violet: 0x9a67ef,
  forest: 0x40b878,
  gold: 0xe0b34b,
  slate: 0x64748b,
};
export function validateStyle(input) {
  const result = {};
  if (input.title !== undefined) {
    if (!profileTitles.includes(input.title))
      throw new Error("Invalid profile title.");
    result.title = input.title;
  }
  if (input.color !== undefined) {
    if (!Object.hasOwn(profileColors, input.color))
      throw new Error("Invalid profile color.");
    result.color = input.color;
  }
  if (input.background !== undefined) {
    if (!validBackground(input.background))
      throw new Error("Invalid profile background.");
    result.background = input.background;
  }
  if (input.motto !== undefined) {
    const motto = input.motto.trim();
    if (motto.length > 100 || [...motto].some((ch) => ch.codePointAt(0) < 32))
      throw new Error("Invalid profile motto.");
    result.motto = motto;
  }
  return result;
}
