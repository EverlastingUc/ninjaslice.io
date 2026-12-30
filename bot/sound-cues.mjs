import { fileURLToPath } from "node:url";
export const soundCues = Object.freeze([
  { id: "confirm", name: "Menu confirmation" },
  { id: "water", name: "Water strike" },
  { id: "fire", name: "Fire strike" },
  { id: "electric", name: "Electric strike" },
  { id: "normal", name: "Normal strike" },
  { id: "grass", name: "Grass strike" },
  { id: "ice", name: "Ice strike" },
  { id: "rock", name: "Rock strike" },
  { id: "flying", name: "Flying strike" },
  { id: "steel", name: "Steel strike" },
  { id: "fairy", name: "Fairy strike" },
  { id: "dark", name: "Dark strike" },
  { id: "dragon", name: "Dragon strike" },
  { id: "guard", name: "Guard" },
  { id: "level_up", name: "Level up" },
  { id: "defeat", name: "Defeat" },
  { id: "evolution", name: "Monster Evolution" },
  { id: "victory", name: "Victory" },
]);
export function soundFile(id) {
  if (!soundCues.some((c) => c.id === id))
    throw new Error("Unknown sound cue.");
  return {
    path: fileURLToPath(
      new URL("./assets/sounds/" + id + ".wav", import.meta.url),
    ),
    name: id + ".wav",
  };
}
