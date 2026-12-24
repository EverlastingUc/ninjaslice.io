// Background IDs are stable. Replace the procedural scene renderer with artwork
// for these IDs when the final backgrounds are ready.
export const profileBackgrounds = Object.freeze([
  { id: "water", name: "Aquamarine" },
  { id: "grass", name: "Verdant Forest" },
  { id: "fire", name: "Emberfall" },
  { id: "electric", name: "Thundercrest" },
  { id: "ice", name: "Frosthaven" },
  { id: "rock", name: "Stonevale" },
  { id: "flying", name: "Skyreach" },
  { id: "steel", name: "Ironforge" },
]);
export function validBackground(id) {
  return profileBackgrounds.some((bg) => bg.id === id);
}
