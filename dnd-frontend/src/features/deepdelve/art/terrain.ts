import { blit, type Grid, mix, raster, rng } from "@features/deepdelve/art/pixel";

const HIZAGKUUR_VEIN = raster(
  [
    ".............s..",
    "....s.......ss..",
    ".....s.....s....",
    "......s...s..o..",
    "...oo....ez.oho.",
    "..ohlodozewolmo.",
    "..olmmowwzommdo.",
    "...omdezeomhdo..",
    "....oewzoddmdo..",
    "...ezwohmdoo....",
    "..ezwodmdo...s..",
    ".swo.ddoo..ss...",
    "..s...oo..s.....",
    "...o............",
    "..odo.......o...",
    "...o............",
  ],
  {
    o: "#352229",
    d: "#743d28",
    m: "#c07a3a",
    l: "#eda65f",
    h: "#ffda9c",
    e: "#4769a7",
    z: "#87d9ff",
    w: "#ebfcff",
    s: "#bfe6ff",
  },
);

type OreArtDetails = { highlights?: { highlight: string; midtone: string }; vein?: Grid };

export const ORE_ART = (
  [
    ["Copper", "#c8743a"],
    ["Tin", "#a9b0b5"],
    ["Iron", "#b08a74"],
    ["Silver", "#dfe3ea"],
    ["Gold", "#f2c14e"],
    ["Electrum", "#e3d27f"],
    ["Cold Iron", "#6f90ab"],
    ["Platinum", "#5898f2", { highlights: { highlight: "#ffffff", midtone: "#a4ccff" } }],
    ["Thermium", "#e0503a"],
    ["Darksteel", "#7a8296"],
    ["Hizagkuur", "#c07a3a", { vein: HIZAGKUUR_VEIN }],
    ["Byeshk", "#a46ad6"],
    ["Scorching Cinder", "#ff8a33"],
    ["Targath", "#c9d6e2"],
    ["Dlarun", "#f4eee0"],
    ["Arandur", "#45d08f"],
    ["Mithral", "#bfe6ff"],
    ["Adamantine", "#d4282f"],
    ["Khyber Dragonshard", "#a8359a"],
    ["Starmetal", "#9db6ff"],
  ] as [name: string, color: string, details?: OreArtDetails][]
).map(([name, color, details]) => ({ name, color, ...details }));

export const STRATA: { name: string; stone: string }[] = [
  { name: "Shallow Seams", stone: "#6f655a" },
  { name: "Old Dwarf Road", stone: "#696a70" },
  { name: "Glimmering Galleries", stone: "#5b6577" },
  { name: "Cold Halls", stone: "#56697b" },
  { name: "Fever Vents", stone: "#6a3c33" },
  { name: "Darkfall Shafts", stone: "#36363f" },
  { name: "The Flamewell", stone: "#5e2418" },
  { name: "Bonewhite Reach", stone: "#a49c8c" },
  { name: "Underdark Verge", stone: "#30263c" },
  { name: "Where the Star Fell", stone: "#1f2448" },
];

const FLECK = [
  "................",
  "..ab............",
  "..bcc......ab...",
  "...d.......bcd..",
  "......ab........",
  ".....abcc.......",
  "......ccd.......",
  "..............a.",
  "..ab..........bc",
  ".abcc...........",
  "..cd.......abb..",
  "...........bcd..",
  "....ab..........",
  "....bcd.....ab..",
  ".............c..",
  "................",
];

export const stoneTile = (depth: number, seed = 1, wall = false): Grid => {
  const base = STRATA[depth - 1].stone;
  const tones = [mix(base, "#000000", 0.28), mix(base, "#000000", 0.12), base, mix(base, "#ffffff", 0.12)];
  const r = rng(depth * 977 + seed * 31);
  const g: Grid = Array.from({ length: 16 }, () => Array.from({ length: 16 }, () => tones[1 + Math.floor(r() * 2.2)]));
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(r() * 15);
    const y = Math.floor(r() * 15);
    g[y][x] = tones[3];
    g[y + 1][x] = tones[0];
    if (r() < 0.5) g[y][x + 1] = tones[0];
  }
  if (depth === 7 && r() < 0.55) {
    let x = Math.floor(r() * 14) + 1;
    let y = Math.floor(r() * 14) + 1;
    for (let k = 0; k < 5; k++) {
      g[y][x] = k % 3 === 1 ? "#ffb347" : "#e0501a";
      if (r() < 0.6) x = Math.max(0, Math.min(14, x + (r() < 0.5 ? 1 : -1)));
      else y = Math.max(0, Math.min(14, y + 1));
    }
  }
  for (let x = 0; x < 16; x++) g[15][x] = mix(g[15][x] as string, "#000000", 0.25);
  for (let y = 0; y < 16; y++) g[y][15] = mix(g[y][15] as string, "#000000", 0.2);
  if (wall) return g.map((row) => row.map((c) => mix(c as string, "#07060a", 0.55)));
  return g;
};

const orient = (rows: string[], k: number) => {
  let g = rows.map((r) => [...r]);
  if (k & 1) g = g.map((r) => r.reverse());
  if (k & 2) g = g.reverse();
  return g;
};

export const oreTile = (oreIdx: number, depth: number): Grid => {
  const g = stoneTile(depth, oreIdx + 3);
  const { color: c, highlights, vein } = ORE_ART[oreIdx];
  if (vein) {
    blit(g, vein, 0, 0);
    return g;
  }
  const pal: Record<string, string> = {
    a: highlights?.highlight ?? mix(c, "#ffffff", 0.6),
    b: highlights?.midtone ?? mix(c, "#ffffff", 0.2),
    c,
    d: mix(c, "#000000", 0.45),
  };
  orient(FLECK, oreIdx % 4).forEach((row, y) => {
    row.forEach((ch, x) => {
      if (pal[ch]) g[y][x] = pal[ch];
    });
  });
  return g;
};

export const cracks = (() => {
  const r = rng(42);
  const segs: [number, number][][] = [];
  for (let k = 0; k < 4; k++) {
    let x = 7 + Math.floor(r() * 3) - 1;
    let y = 7 + Math.floor(r() * 3) - 1;
    const dx = [1, -1, 1, -1][k];
    const dy = [1, 1, -1, -1][k];
    const line: [number, number][] = [];
    for (let i = 0; i < 7; i++) {
      line.push([x, y]);
      if (r() < 0.6) x += dx;
      else y += dy;
      if (r() < 0.3) y += dy;
      x = Math.max(0, Math.min(15, x));
      y = Math.max(0, Math.min(15, y));
    }
    segs.push(line);
  }
  return (stage: number) => segs.slice(0, stage).flat();
})();
