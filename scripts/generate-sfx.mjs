// Deterministic, original non-musical game SFX. Run with node scripts/generate-sfx.mjs.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const rate = 24000;
const dir = fileURLToPath(new URL("../bot/assets/sounds/", import.meta.url));
mkdirSync(dir, { recursive: true });
function wav(samples) {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) =>
    b.writeInt16LE(
      Math.round(Math.max(-1, Math.min(1, v)) * 28000),
      44 + i * 2,
    ),
  );
  return b;
}
const specs = {
  confirm: [0.25, 520, 880, 0],
  water: [0.65, 620, 130, 0.65],
  fire: [0.7, 190, 65, 0.8],
  electric: [0.45, 1100, 260, 0.7],
  normal: [0.25, 220, 75, 0.55],
  grass: [0.6, 760, 320, 0.6],
  ice: [0.65, 1450, 720, 0.3],
  rock: [0.65, 95, 40, 0.8],
  flying: [0.7, 340, 820, 0.7],
  steel: [0.5, 1350, 380, 0.25],
  fairy: [0.85, 880, 1760, 0.05],
  dark: [0.8, 160, 50, 0.4],
  dragon: [1.0, 120, 62, 0.65],
  guard: [0.4, 460, 220, 0.15],
  level_up: [0.9, 440, 1320, 0],
  defeat: [0.8, 420, 120, 0.1],
  evolution: [1.3, 280, 1100, 0.08],
  victory: [0.8, 520, 1040, 0],
};
for (const [id, [seconds, start, end, noise]] of Object.entries(specs)) {
  let phase = 0,
    seed = 12345;
  const samples = Array.from({ length: Math.floor(seconds * rate) }, (_, i) => {
    const t = i / (seconds * rate),
      f = start * (end / start) ** t;
    phase += (2 * Math.PI * f) / rate;
    seed = (1664525 * seed + 1013904223) >>> 0;
    const hiss = seed / 2147483648 - 1;
    const env = Math.min(1, t * 30) * (1 - t) ** 1.5;
    const pulse =
      id === "victory" ? 0.65 + 0.35 * Math.sin(6 * Math.PI * t) : 1;
    return 0.75 * env * pulse * ((1 - noise) * Math.sin(phase) + noise * hiss);
  });
  writeFileSync(dir + "/" + id + ".wav", wav(samples));
}
