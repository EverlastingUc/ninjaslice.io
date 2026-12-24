import { profileColors } from "./profile-style.mjs";
import { readFileSync, statSync } from "node:fs";
import pngjs from "pngjs";
import { validBackground } from "./profile-backgrounds.mjs";
import { levelInfo } from "./progression.mjs";
import { rankName } from "./rank-rules.mjs";
import { deflateSync } from "node:zlib";

// Original, low-resolution scene art. All coordinates are logical pixels.
const glyphs = {
  A: "0E11111F111111",
  B: "1E11111E11111E",
  C: "0E11101010110E",
  D: "1E11111111111E",
  E: "1F10101E10101F",
  F: "1F10101E101010",
  G: "0E11101711110F",
  H: "1111111F111111",
  I: "0E04040404040E",
  J: "0702020212120C",
  K: "11121418141211",
  L: "1010101010101F",
  M: "111B1515111111",
  N: "11191513111111",
  O: "0E11111111110E",
  P: "1E11111E101010",
  Q: "0E11111115120D",
  R: "1E11111E141211",
  S: "0F10100E01011E",
  T: "1F040404040404",
  U: "1111111111110E",
  V: "11111111110A04",
  W: "11111115151B11",
  X: "11110A040A1111",
  Y: "11110A04040404",
  Z: "1F01020408101F",
  0: "0E11131519110E",
  1: "040C040404040E",
  2: "0E11010204081F",
  3: "1E01010601011E",
  4: "02060A121F0202",
  5: "1F10101E01011E",
  6: "0E10101E11110E",
  7: "1F010204080808",
  8: "0E11110E11110E",
  9: "0E11110F01010E",
  ":": "00040400040400",
  "/": "01020204080810",
  "-": "0000001F000000",
  ".": "00000000000C0C",
  "?": "0E110102040004",
  "!": "04040404040004",
  " ": "00000000000000",
};
const palettes = {
  water: ["#91dce7", "#d0f2e7", "#589fb5", "#397b99", "#235873", "#59bfc9"],
  fire: ["#f3ad80", "#ffe0aa", "#c36c60", "#895564", "#55425a", "#ec7747"],
  grass: ["#a8d9a0", "#e0edb5", "#76a96b", "#4a815d", "#315943", "#7fba57"],
  electric: ["#aaa9e9", "#e1d9ff", "#7779b8", "#505a91", "#343e69", "#e0bd4c"],
  ice: ["#a7d8eb", "#e6f5ff", "#83adc8", "#5885a8", "#396284", "#88e0ed"],
  rock: ["#d8b793", "#f2d7ae", "#ad8468", "#805f55", "#574842", "#b89a72"],
  flying: ["#96cce9", "#dff5ff", "#72a9c1", "#4d789e", "#395378", "#83d4d6"],
  steel: ["#aab9c9", "#dce5e8", "#8296a9", "#596e83", "#38495e", "#a6cad1"],
};
const villageElements = {
  aquamarine: "water",
  flamecrest: "fire",
  emberfall: "fire",
  voltaris: "electric",
  thundercrest: "electric",
  verdantia: "grass",
  "verdant forest": "grass",
  frosthaven: "ice",
  stonevale: "rock",
  skyreach: "flying",
  ironforge: "steel",
};
function canvas(w, h) {
  const pixels = Buffer.alloc(w * h * 3);
  const cache = new Map();
  function color(c) {
    if (!cache.has(c)) cache.set(c, Buffer.from(c.slice(1), "hex"));
    return cache.get(c);
  }
  function dot(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = color(c),
      i = (y * w + x) * 3;
    pixels[i] = p[0];
    pixels[i + 1] = p[1];
    pixels[i + 2] = p[2];
  }
  function rect(x, y, a, b, c) {
    for (let j = Math.max(0, Math.floor(y)); j < Math.min(h, y + b); j++)
      for (let i = Math.max(0, Math.floor(x)); i < Math.min(w, x + a); i++)
        dot(i, j, c);
  }
  function poly(points, c) {
    const lo = Math.floor(Math.min(...points.map((p) => p[1])));
    const hi = Math.ceil(Math.max(...points.map((p) => p[1])));
    for (let y = lo; y <= hi; y++) {
      const xs = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [a, b] = points[i],
          [d, e] = points[j];
        if (b > y !== e > y) xs.push(a + ((y - b) * (d - a)) / (e - b));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.ceil(xs[i]); x <= Math.floor(xs[i + 1]); x++)
          dot(x, y, c);
    }
  }
  function ellipse(x, y, a, b, c) {
    for (let j = -b; j <= b; j++)
      for (let i = -a; i <= a; i++)
        if ((i * i) / (a * a) + (j * j) / (b * b) <= 1) dot(x + i, y + j, c);
  }
  function text(s, x, y, c, max = 40) {
    for (const ch of String(s).toUpperCase().slice(0, max)) {
      const g = glyphs[ch] ?? glyphs["?"];
      for (let j = 0; j < 7; j++) {
        const bits = parseInt(g.slice(j * 2, j * 2 + 2), 16);
        for (let i = 0; i < 5; i++)
          if (bits & (1 << (4 - i))) dot(x + i, y + j, c);
      }
      x += 6;
    }
  }
  return { pixels, dot, rect, poly, ellipse, text };
}
const ink = "#20243a",
  dark = "#33364e",
  shade = "#505570",
  light = "#eaf3ed";
function ninja(c, x, y, scale, element, back = false) {
  const [, , , , , accent] = palettes[element] ?? palettes.water;
  const R = (a, b, w, h, col) =>
    c.rect(x + a * scale, y + b * scale, w * scale, h * scale, col);
  const P = (pts, col) =>
    c.poly(
      pts.map(([a, b]) => [x + a * scale, y + b * scale]),
      col,
    );
  // Scarf tails and silhouette
  P(
    [
      [13, 15],
      [4, 18],
      [-6, 27],
      [-10, 26],
      [-4, 19],
      [10, 12],
    ],
    ink,
  );
  P(
    [
      [12, 15],
      [2, 20],
      [-6, 24],
      [-3, 20],
      [10, 14],
    ],
    accent,
  );
  P(
    [
      [12, 18],
      [1, 24],
      [-3, 31],
      [-6, 30],
      [-3, 22],
      [8, 17],
    ],
    accent,
  );
  P(
    [
      [10, 3],
      [17, 0],
      [25, 2],
      [29, 8],
      [28, 17],
      [24, 22],
      [28, 27],
      [31, 43],
      [27, 47],
      [25, 39],
      [24, 48],
      [29, 58],
      [26, 62],
      [20, 61],
      [17, 51],
      [14, 61],
      [5, 62],
      [5, 58],
      [10, 46],
      [8, 35],
      [5, 42],
      [1, 40],
      [5, 25],
      [11, 20],
      [7, 14],
      [7, 8],
    ],
    ink,
  );
  P(
    [
      [11, 22],
      [22, 21],
      [27, 27],
      [29, 40],
      [25, 41],
      [22, 32],
      [22, 45],
      [11, 45],
      [9, 32],
      [6, 39],
      [3, 38],
      [7, 27],
    ],
    shade,
  );
  P(
    [
      [12, 23],
      [18, 25],
      [21, 22],
      [24, 29],
      [22, 39],
      [12, 39],
      [10, 30],
    ],
    dark,
  );
  R(10, 41, 14, 4, accent);
  P(
    [
      [11, 46],
      [17, 46],
      [15, 54],
      [12, 58],
      [8, 58],
    ],
    dark,
  );
  P(
    [
      [18, 46],
      [23, 46],
      [26, 57],
      [21, 58],
    ],
    shade,
  );
  R(5, 58, 8, 3, ink);
  R(21, 58, 8, 3, ink);
  P(
    [
      [8, 8],
      [12, 3],
      [22, 2],
      [27, 7],
      [27, 13],
      [23, 17],
      [11, 17],
      [8, 13],
    ],
    dark,
  );
  P(
    [
      [10, 7],
      [15, 3],
      [22, 4],
      [25, 7],
      [17, 6],
    ],
    shade,
  );
  R(8, 10, 19, 3, accent);
  if (!back) {
    P(
      [
        [12, 13],
        [25, 13],
        [24, 18],
        [20, 21],
        [15, 20],
        [12, 17],
      ],
      "#d9a384",
    );
    R(13, 15, 4, 2, ink);
    R(21, 15, 3, 2, ink);
    P(
      [
        [12, 18],
        [24, 18],
        [21, 22],
        [16, 22],
      ],
      ink,
    );
    R(15, 9, 7, 4, "#a9b8c5");
    R(18, 10, 2, 2, ink);
  } else {
    P(
      [
        [10, 13],
        [25, 13],
        [24, 19],
        [19, 21],
        [12, 19],
      ],
      ink,
    );
    R(15, 11, 4, 3, light);
    P(
      [
        [13, 27],
        [19, 25],
        [22, 29],
        [19, 35],
        [13, 34],
      ],
      accent,
    );
  }
  R(3, 37, 4, 4, "#d9a384");
  R(25, 39, 4, 4, "#d9a384");
}
function creature(c, name, element) {
  const accent = (palettes[element] ?? palettes.water)[5];
  const P = (points, color) =>
    c.poly(
      points.map(([x, y]) => [214 + x, 43 + y]),
      color,
    );
  const R = (x, y, w, h, color) => c.rect(214 + x, 43 + y, w, h, color);
  if (name === "Mist Wolf" || name === "Briar Prowler") {
    P(
      [
        [6, 30],
        [0, 20],
        [1, 13],
        [10, 21],
        [16, 18],
        [30, 16],
        [34, 7],
        [38, 13],
        [43, 6],
        [44, 18],
        [49, 24],
        [46, 30],
        [39, 32],
        [36, 41],
        [31, 42],
        [31, 34],
        [20, 35],
        [16, 42],
        [11, 42],
        [13, 32],
      ],
      ink,
    );
    P(
      [
        [8, 26],
        [16, 21],
        [30, 19],
        [35, 12],
        [38, 18],
        [42, 12],
        [42, 21],
        [46, 25],
        [41, 29],
        [34, 28],
        [31, 33],
        [18, 32],
        [15, 38],
        [14, 33],
      ],
      shade,
    );
    P(
      [
        [2, 17],
        [9, 24],
        [14, 26],
        [8, 27],
      ],
      accent,
    );
    P(
      [
        [27, 20],
        [35, 17],
        [38, 22],
        [34, 28],
        [29, 26],
      ],
      accent,
    );
    R(39, 21, 3, 2, light);
    R(45, 25, 3, 2, ink);
  } else {
    P(
      [
        [23, 22],
        [7, 7],
        [0, 11],
        [3, 24],
        [15, 31],
        [5, 36],
        [13, 40],
        [24, 32],
        [33, 40],
        [43, 35],
        [34, 30],
        [47, 20],
        [48, 8],
        [39, 7],
        [26, 22],
      ],
      ink,
    );
    P(
      [
        [21, 23],
        [7, 11],
        [4, 14],
        [7, 23],
        [18, 28],
      ],
      accent,
    );
    P(
      [
        [27, 23],
        [40, 11],
        [45, 12],
        [43, 22],
        [32, 28],
      ],
      accent,
    );
    P(
      [
        [18, 31],
        [10, 36],
        [15, 37],
        [24, 30],
        [32, 37],
        [38, 35],
        [29, 30],
      ],
      shade,
    );
    c.ellipse(238, 68, 4, 10, dark);
    R(21, 16, 2, 3, light);
    R(26, 16, 2, 3, light);
  }
}
function scenery(c, element) {
  const [sky, cloud, far, mid, ground, accent] = palettes[element];
  c.rect(0, 0, 300, 126, sky);
  c.ellipse(249, 23, 13, 13, cloud);
  for (const [x, y] of [
    [16, 15],
    [86, 25],
    [170, 12],
  ]) {
    c.rect(x, y, 27, 3, cloud);
    c.rect(x + 5, y - 3, 15, 3, cloud);
  }
  c.poly(
    [
      [0, 75],
      [0, 48],
      [22, 32],
      [40, 47],
      [65, 22],
      [88, 48],
      [111, 35],
      [140, 54],
      [172, 28],
      [198, 49],
      [222, 36],
      [253, 50],
      [279, 29],
      [300, 44],
      [300, 89],
    ],
    far,
  );
  c.poly(
    [
      [51, 36],
      [65, 22],
      [78, 38],
      [66, 32],
      [61, 39],
    ],
    cloud,
  );
  c.poly(
    [
      [0, 87],
      [0, 61],
      [24, 49],
      [46, 60],
      [71, 44],
      [93, 59],
      [122, 52],
      [150, 64],
      [183, 46],
      [210, 58],
      [241, 49],
      [268, 63],
      [300, 48],
      [300, 92],
    ],
    mid,
  );
  if (element === "grass") {
    for (let x = 4; x < 300; x += 17) {
      c.rect(x, 65, 3, 20, ground);
      c.poly(
        [
          [x - 8, 72],
          [x + 1, 51 + (x % 5)],
          [x + 10, 72],
        ],
        ground,
      );
      c.poly(
        [
          [x - 6, 67],
          [x + 1, 54 + (x % 5)],
          [x + 5, 66],
        ],
        far,
      );
    }
  } else if (element === "water") {
    c.rect(0, 77, 300, 19, accent);
    for (let x = 3; x < 300; x += 23) c.rect(x, 80 + (x % 11), 12, 1, cloud);
    c.rect(31, 62, 31, 13, ground);
    c.poly(
      [
        [27, 63],
        [46, 52],
        [66, 63],
      ],
      dark,
    );
    c.rect(43, 66, 6, 9, mid);
  } else {
    for (const x of [18, 42, 236, 262]) {
      const top = 52 + (x % 9);
      c.rect(x, top, 12, 83 - top, ground);
      c.poly(
        [
          [x - 2, top],
          [x + 6, top - 9],
          [x + 14, top],
        ],
        dark,
      );
      c.rect(x + 4, top + 5, 3, 5, accent);
    }
  }
  c.poly(
    [
      [0, 91],
      [39, 85],
      [82, 91],
      [133, 82],
      [180, 86],
      [226, 80],
      [268, 86],
      [300, 82],
      [300, 127],
      [0, 127],
    ],
    ground,
  );
  c.poly(
    [
      [0, 113],
      [46, 100],
      [93, 104],
      [155, 94],
      [219, 102],
      [265, 96],
      [300, 101],
      [300, 127],
      [0, 127],
    ],
    mid,
  );
  for (let x = 3; x < 300; x += 13) c.rect(x, 109 + ((x * 7) % 15), 3, 1, far);
  c.ellipse(66, 115, 41, 8, ground);
  c.ellipse(235, 88, 29, 5, ground);
}
function effect(c, element, actor = 0) {
  const col = (palettes[element] ?? palettes.water)[5];
  if (actor === 1) {
    c.poly(
      [
        [177, 63],
        [165, 67],
        [168, 63],
        [139, 77],
        [146, 68],
        [125, 75],
        [144, 62],
        [141, 66],
        [165, 58],
      ],
      col,
    );
    c.poly(
      [
        [165, 65],
        [143, 73],
        [153, 66],
      ],
      light,
    );
    return;
  }
  c.poly(
    [
      [122, 73],
      [135, 67],
      [132, 72],
      [159, 60],
      [152, 69],
      [174, 64],
      [155, 75],
      [159, 72],
      [136, 82],
    ],
    col,
  );
  c.poly(
    [
      [133, 74],
      [155, 67],
      [145, 74],
      [137, 77],
    ],
    light,
  );
  for (const [x, y] of [
    [120, 67],
    [164, 57],
    [171, 78],
    [129, 84],
  ])
    c.rect(x, y, 3, 2, col);
}
function panel(c, x, y, w, h) {
  c.rect(x, y, w, h, ink);
  c.rect(x + 1, y + 1, w - 2, h - 2, light);
  c.rect(x + 3, y + 3, w - 6, h - 6, "#d6e5de");
}
function hp(c, x, y, w, hp, max) {
  c.rect(x, y, w, 5, ink);
  const ratio = Math.max(0, Math.min(1, hp / max));
  c.rect(
    x + 1,
    y + 1,
    Math.floor((w - 2) * ratio),
    3,
    ratio > 0.5 ? "#4eaa69" : ratio > 0.2 ? "#d5a348" : "#c65a55",
  );
}
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type),
    body = Buffer.concat([name, data]);
  let crc = 0xffffffff;
  for (const b of body) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, out.length - 4);
  return out;
}
function png(pixels, w, h, scale) {
  const width = w * scale,
    height = h * scale,
    stride = width * 3;
  const scan = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const src = (Math.floor(y / scale) * w + Math.floor(x / scale)) * 3;
      pixels.copy(scan, y * (stride + 1) + 1 + x * 3, src, src + 3);
    }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(scan)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
export function renderBattle(battle) {
  const s = battle.state;
  const element =
    villageElements[String(s.encounterVillage ?? "").toLowerCase()] ??
    s.elements?.[0] ??
    "water";
  const theme = palettes[element] ? element : "water";
  const c = canvas(300, 207);
  scenery(c, theme);
  if (
    s.kind === "wild" &&
    [
      "Mist Wolf",
      "Briar Prowler",
      "Ember Moth",
      "Fern Sprite",
      "Storm Mote",
    ].includes(s.enemy)
  )
    creature(c, s.enemy, theme);
  else ninja(c, 222, 36, 0.85, s.elements?.[1] ?? theme);
  ninja(c, 49, 54, 1.02, s.elements?.[0] ?? theme, true);
  if (s.visualAction && !["guard", "focus", "item"].includes(s.visualAction))
    effect(c, s.elements?.[s.visualActor ?? 0] ?? theme, s.visualActor ?? 0);
  panel(c, 7, 7, 108, 24);
  c.text(
    s.kind === "wild" ? s.enemy : (s.names?.[1] ?? "Ninja 2"),
    13,
    12,
    ink,
    16,
  );
  c.text(s.levels?.[1] ? "LV " + s.levels[1] : "HP", 13, 22, ink);
  hp(c, 42, 22, 63, s.hp[1], s.maxHp?.[1] ?? (s.kind === "wild" ? 60 : 100));
  panel(c, 181, 101, 112, 24);
  c.text(s.names?.[0] ?? "Your Ninja", 187, 106, ink, 16);
  c.text(s.levels?.[0] ? "LV " + s.levels[0] : "HP", 187, 116, ink);
  hp(c, 216, 116, 67, s.hp[0], s.maxHp?.[0] ?? 100);
  panel(c, 3, 128, 294, 76);
  const words = String(s.log ?? "")
    .toUpperCase()
    .split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    if (line && (line + " " + word).length > 47) {
      lines.push(line);
      line = "";
    }
    line += (line ? " " : "") + word;
  }
  if (line) lines.push(line);
  const heading =
    battle.status === "complete"
      ? "BATTLE COMPLETE"
      : s.kind === "duel"
        ? "TURN " + (s.names?.[s.turn] ?? "NINJA " + (s.turn + 1))
        : "WILD BATTLE";
  c.text(
    heading + "  ROUND " + (s.order?.round ?? s.version + 1),
    9,
    134,
    ink,
    47,
  );
  lines.slice(0, 4).forEach((text, i) => c.text(text, 9, 145 + i * 9, ink, 47));
  c.text(
    "ENERGY " +
      s.energy[0] +
      "  HP " +
      s.hp[0] +
      "/100  FOE " +
      s.hp[1] +
      (s.effects?.burn?.some(Boolean) ? "  BURN" : "") +
      (s.effects?.shield?.some(Boolean) ? "  SHIELD" : ""),
    9,
    190,
    shade,
    47,
  );
  return png(c.pixels, 300, 207, 3);
}

const backgroundCache = new Map();
function backgroundArtwork(theme) {
  if (!validBackground(theme)) return null;
  if (backgroundCache.has(theme)) return backgroundCache.get(theme);
  let result = null;
  const file = new URL(
    "./assets/profile-backgrounds/" + theme + ".png",
    import.meta.url,
  );
  try {
    if (statSync(file).size <= 8 * 1024 * 1024) {
      const data = readFileSync(file);
      if (
        data.length >= 24 &&
        data.readUInt32BE(16) <= 4096 &&
        data.readUInt32BE(20) <= 4096
      )
        result = pngjs.PNG.sync.read(data);
    }
  } catch {
    // An absent or invalid optional asset falls back to the built-in scene.
  }
  backgroundCache.set(theme, result);
  return result;
}
function drawArtwork(c, image) {
  const scale = Math.max(300 / image.width, 126 / image.height);
  const offsetX = (image.width - 300 / scale) / 2;
  const offsetY = (image.height - 126 / scale) / 2;
  for (let y = 0; y < 126; y++)
    for (let x = 0; x < 300; x++) {
      const sx = Math.min(image.width - 1, Math.floor(offsetX + x / scale));
      const sy = Math.min(image.height - 1, Math.floor(offsetY + y / scale));
      const i = (sy * image.width + sx) * 4;
      const alpha = image.data[i + 3] / 255;
      const dest = (y * 300 + x) * 3;
      const rgb = Buffer.from(
        [0, 1, 2].map((k) =>
          Math.round(
            image.data[i + k] * alpha + c.pixels[dest + k] * (1 - alpha),
          ),
        ),
      );
      c.dot(x, y, "#" + rgb.toString("hex"));
    }
}
// Profile card backgrounds use the same eight scene themes as the battle art.
export function renderProfileCard(player, stats, ranking, user) {
  const theme = palettes[player.profile_background]
    ? player.profile_background
    : (villageElements[player.village] ?? "water");
  const c = canvas(300, 207);
  scenery(c, theme);
  const artwork = backgroundArtwork(theme);
  if (artwork) drawArtwork(c, artwork);
  const accent = Object.hasOwn(profileColors, player.profile_color ?? "")
    ? "#" + profileColors[player.profile_color].toString(16).padStart(6, "0")
    : (palettes[theme] ?? palettes.water)[5];
  c.rect(0, 0, 300, 27, ink);
  c.rect(0, 25, 300, 2, accent);
  c.text(user.name, 10, 9, light, 38);
  c.rect(0, 126, 300, 81, ink);
  c.rect(3, 129, 294, 75, dark);
  c.ellipse(64, 118, 34, 6, ink);
  ninja(c, 40, 38, 1.25, theme, true);
  panel(c, 137, 34, 156, 87);
  c.text(user.name, 144, 42, ink, 23);
  c.text(player.profile_title ?? "Shinobi", 144, 54, shade, 23);
  c.rect(144, 65, 140, 1, shade);
  c.text("VILLAGE " + player.village, 144, 72, ink, 23);
  c.text(
    "RANK " +
      (ranking?.rank ??
        rankName(ranking?.rating ?? 1000, ranking?.matches ?? 0)),
    144,
    83,
    ink,
    23,
  );
  c.text("ELO " + (ranking?.rating ?? 1000), 144, 94, ink, 23);
  c.text("COINS " + player.coins, 144, 105, ink, 23);
  const { level, progress, required } = levelInfo(player.xp);
  c.text("LEVEL " + level, 10, 136, light);
  c.text(progress + " / " + required + " XP", 150, 136, light, 23);
  c.rect(10, 147, 280, 7, ink);
  c.rect(11, 148, Number((progress * 278n) / required), 5, accent);
  c.text(
    "WINS " + stats.wins + "   LOSSES " + stats.losses,
    10,
    161,
    light,
    46,
  );
  c.text(
    "WIN RATE " +
      stats.winRate +
      "%" +
      (user.element ? "   ELEMENT " + user.element : ""),
    10,
    173,
    light,
    46,
  );
  c.text(
    "FIGHTER " + player.fighter + "   GUIDE " + player.guide,
    10,
    185,
    light,
    46,
  );
  return png(c.pixels, 300, 207, 3);
}
