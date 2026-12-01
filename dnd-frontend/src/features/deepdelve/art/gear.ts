import { pickaxe } from "@features/deepdelve/art/gearSprites/pickaxe";
import { gauntlets } from "@features/deepdelve/art/gearSprites/gauntlets";
import { helm } from "@features/deepdelve/art/gearSprites/helm";
import { charm } from "@features/deepdelve/art/gearSprites/charm";
import { satchel } from "@features/deepdelve/art/gearSprites/satchel";
import { boots } from "@features/deepdelve/art/gearSprites/boots";
import { holdingSprite } from "@features/deepdelve/art/materials";
import { blank, blit, type Grid, mix, ramp, raster, rotateCW } from "@features/deepdelve/art/pixel";
import { GEAR_SLOTS, type GearSlot, SETS, type Tiers } from "@features/deepdelve/domain/gear";

type Detail = { from: number; shape: number; rows: Record<number, string> };

type DollSlot = "helm" | "gauntlets" | "satchel" | "charm";

const G: Record<GearSlot, string[][]> = { pickaxe, gauntlets, helm, charm, satchel, boots };

const DETAILS: Record<GearSlot, Detail[]> = {
  pickaxe: [
    { from: 2, shape: 0, rows: { 10: "....kK", 12: "..kK" } },
    { from: 3, shape: 2, rows: { 3: ".......gG" } },
    { from: 4, shape: 2, rows: { 10: "...kK", 12: ".kK" } },
    { from: 5, shape: 2, rows: { 6: ".h", 8: ".............l" } },
  ],
  gauntlets: [
    { from: 2, shape: 0, rows: { 7: "...l..l..l..l" } },
    { from: 4, shape: 0, rows: { 14: "....d...d...d" } },
    { from: 5, shape: 0, rows: { 12: "......kKlKk" } },
  ],
  helm: [
    { from: 2, shape: 0, rows: { 7: "...h........l" } },
    { from: 4, shape: 0, rows: { 1: ".......oo", 2: ".......hl" } },
    { from: 5, shape: 0, rows: { 13: "..olo......olo", 14: "...o.......o" } },
  ],
  charm: [
    { from: 2, shape: 0, rows: { 1: "....lm....ml", 2: ".....l....l", 3: "......m..m" } },
    { from: 4, shape: 0, rows: { 12: ".......o", 13: "......olo", 14: ".......o" } },
    { from: 5, shape: 0, rows: { 6: "...o........o", 7: "..ol........lo", 8: "...o........o" } },
  ],
  satchel: [
    { from: 2, shape: 0, rows: { 9: "..h.........h", 12: "..l.........l" } },
    { from: 4, shape: 0, rows: { 9: ".......hd", 10: ".......hd", 11: ".......hd" } },
    { from: 5, shape: 0, rows: { 2: ".....uUUUu", 3: "....uUuuuUu" } },
  ],
  boots: [
    { from: 2, shape: 0, rows: { 11: "...ohll..h..h" } },
    { from: 4, shape: 0, rows: { 6: "....okgGko" } },
  ],
};

const DWARF = [
  "................",
  "................",
  "................",
  "................",
  ".....xxxxxx.....",
  "....xssssssx....",
  "....xsxssxsx....",
  "....xSssssSx....",
  "...xrrsSSsrrx...",
  "...xrRrrrrRrx...",
  ".xxuxrRrrRrxuxx.",
  "xuUuuxrRRrxuuUux",
  "xuUuuuxrrxuuuUux",
  "xsxuUuuxxuuUuxsx",
  "xssxkkkkkkkkxssx",
  ".xxxuUuuuuUuxxx.",
  "...xuuuxxuuux...",
  "...xkkkx.xkkkx..",
  "..xkKkkx.xkKkkx.",
  "..xxxxxx.xxxxxx.",
];

const DOLL: Record<DollSlot, (string | number)[][]> = {
  helm: [
    ["", "......oooo......", "....oohhllmoo...", "...ohhlmmmmmdo..", "...olmmoyommdo..", "..ohhllgGmmddo.."],
    ["", ".b....oooo....b.", ".bB.oohhllmoo.Bb", "..bBohlmmmmmdBb.", "...olmmogommdo..", "..ohhllgGmmddo.."],
    [
      "......a.........",
      ".....aAa..a.....",
      "....oaAAaaoo....",
      "..aohhlAllmmoa..",
      "...olmmogommdo..",
      "..ohhllgGmmddo..",
    ],
    [
      "A..............A",
      "AA....oooo....AA",
      ".AA.oohhllmoo.AA",
      "..AAohlmmmmmdAA.",
      "...olmmogommdo..",
      "..ohhllgGmmddo..",
    ],
    [
      ".......oa.......",
      "a.....oaao.....a",
      "aa..oohhllmoo.aa",
      ".aaohlmmmmmmdaa.",
      "...olmaoGoamdo..",
      "..ohhlaaGaaddo..",
    ],
    [
      "..A.....A.....A.",
      "..a..A.aAa.A..a.",
      "..aaaaaaaaaaaaa.",
      "...ohlmmmmmmdo..",
      "...olmmoGommdo..",
      "..ohhllGgmmddo..",
    ],
  ],
  gauntlets: [
    [13, "ol............lo", "olm..........mlo", ".dd..........dd."],
    [12, "o..............o", "ol............lo", "olm..........mlo", ".dd..........dd."],
    [
      9,
      "a..............a",
      "Aa............aA",
      "oo............oo",
      "ol............lo",
      "olm..........mlo",
      ".aa..........aa.",
    ],
    [
      9,
      "A..............A",
      "AA............AA",
      "oA............Ao",
      "ol............lo",
      "olm..........mlo",
      ".hh..........hh.",
    ],
    [
      9,
      "a..............a",
      "ao............oa",
      "oao..........oao",
      "ol............lo",
      "olm..........mlo",
      ".aa..........aa.",
    ],
    [
      9,
      "A..............A",
      "o..............o",
      "oa............ao",
      "ol............lo",
      "olG..........Glo",
      ".dd..........dd.",
    ],
  ],
  satchel: [
    [15, "........oooooo..", "........ohlgdo..", "........odmmdo..", "........oooooo.."],
    [14, "........oooooo..", "........ohllmo..", "........olgGdo..", "........odmmdo..", "........oooooo.."],
    [14, "........ooaooo..", "........ohaAmo..", "........olgGdo..", "........odmmdo..", "........oaoaoo.."],
    [14, "........oooooo..", ".......AohllmoA.", ".......AolgGdoA.", "........odmmdo..", "........oooooo.."],
    [14, ".......aoooooa..", "........ohllmo..", "........olgGdo..", "........oaaado..", ".......aoooooa.."],
    [14, "........ooAooo..", "........ohllmo..", "........oAgGAo..", "........odmmdo..", "........ooAooo.."],
  ],
  charm: [
    [11, "......olmo......", "......ogGo......", ".......oo......."],
    [10, ".......oo.......", "......olmo......", ".....ogGGgo.....", "......oggo......", ".......oo......."],
    [
      9,
      ".......aa.......",
      "......oAAo......",
      "......olmo......",
      ".....agGGga.....",
      "......oggo......",
      ".......oo.......",
    ],
    [10, ".......oo.......", "....A.olmo.A....", "...AAogGGgoAA...", "....A.oggo.A....", ".......oo......."],
    [10, ".......aa.......", "......oaao......", ".....agGGga.....", "......oaao......", ".......aa......."],
    [
      9,
      ".......AA.......",
      ".......oo.......",
      "......oGGo......",
      "....AoGgGGoA....",
      "......oGGo......",
      ".......oo.......",
    ],
  ],
};

export const BASE: Record<string, string> = {
  x: "#1c1410",
  s: "#e2aa7c",
  S: "#b97a52",
  r: "#c4562b",
  R: "#8a3418",
  u: "#3d6a86",
  U: "#5c8fae",
  k: "#5a3a22",
  K: "#7d5433",
  w: "#6b4423",
  W: "#9a6a3c",
  y: "#ffd77a",
  Y: "#fff4c2",
  b: "#e8dcc0",
  B: "#b8a88a",
};

const PICK_SHAPES = [0, 0, 0, 2, 2, 2, 1, 4, 5, 3, 6];

export const pickShape = (tier: number) => PICK_SHAPES[tier];

const shapeOf = (tier: number) => Math.max(0, tier - 5);

const bootShape = (tier: number) => (tier >= 8 ? 2 : tier >= 6 ? 1 : 0);

const detailed = (slot: GearSlot, tier: number) => {
  const shape = slot === "pickaxe" ? pickShape(tier) : slot === "boots" ? bootShape(tier) : shapeOf(tier);
  const g = G[slot][shape].map((r) => [...r]);
  for (const d of DETAILS[slot])
    if (d.shape === shape && tier >= d.from)
      for (const [y, row] of Object.entries(d.rows))
        [...row].forEach((ch, x) => {
          if (ch !== ".") g[+y][x] = ch;
        });
  return g.map((r) => r.join(""));
};

const paletteFor = (slot: GearSlot, tier: number) => {
  const set = SETS[tier];
  const r = ramp(set.perSlot?.[slot] ?? set.base);
  const accent = set.accent ?? r.l;
  return {
    ...BASE,
    ...r,
    g: set.gem ?? r.m,
    G: set.gem ? mix(set.gem, "#ffffff", 0.6) : r.l,
    a: accent,
    A: mix(accent, "#ffffff", 0.55),
  };
};

export const item = (slot: GearSlot, tier: number) =>
  tier > 10 ? holdingSprite() : raster(detailed(slot, tier), paletteFor(slot, tier));

const overlay = (spec: (string | number)[], pal: Record<string, string>) =>
  typeof spec[0] === "number"
    ? { y: spec[0], px: raster(spec.slice(1) as string[], pal) }
    : { y: 0, px: raster(spec as string[], pal) };

export const fullSet = (tiers: Tiers) => {
  const t = tiers.pickaxe;
  return t >= 6 && GEAR_SLOTS.every((s) => tiers[s] === t) ? t : 0;
};

const tunicFor = (tiers: Tiers) => {
  const set = fullSet(tiers);
  if (!set) return BASE;
  const r = ramp(SETS[set].base);
  return { ...BASE, u: r.d, U: r.m, k: mix(r.o, "#5a3a22", 0.4), K: r.d };
};

const dwarfBase = (tiers: Tiers) => {
  const g = raster(DWARF, tunicFor(tiers));
  const t = tiers.boots ?? 0;
  if (!t) return g;
  const pal = paletteFor("boots", t);
  for (let y = 17; y < 20; y++)
    DWARF[y].split("").forEach((ch, x) => {
      if (ch === "k") g[y][x] = pal.m;
      else if (ch === "K") g[y][x] = pal.a;
    });
  return g;
};

export const dwarfOnly = (tiers: Tiers) => {
  const out = blank(30, 20);
  blit(out, dwarfBase(tiers), 0, 0);
  for (const slot of ["gauntlets", "satchel", "charm", "helm"] as DollSlot[]) {
    const t = tiers[slot];
    const o = overlay(DOLL[slot][shapeOf(t)], paletteFor(slot, t));
    blit(out, o.px, 0, o.y);
  }
  return out;
};

export const dwarfParts = (tiers: Tiers) => {
  const full = dwarfOnly(tiers);
  const base = dwarfBase(tiers);
  const body = full.map((r) => [...r]);
  const left = blank(30, 20);
  const right = blank(30, 20);
  for (let y = 17; y < 20; y++)
    for (let x = 0; x < 16; x++) {
      if (!base[y][x] || full[y][x] !== base[y][x]) continue;
      (x < 8 ? left : right)[y][x] = full[y][x];
      body[y][x] = null;
    }
  const blink = body.map((r) => [...r]);
  for (const x of [6, 9]) if (blink[6][x] === BASE.x) blink[6][x] = BASE.S;
  return { body, blink, left, right };
};

export const sleeper = (tiers: Tiers): Grid => {
  const g = dwarfOnly(tiers).map((r) => [...r]);
  for (const x of [6, 9]) g[6][x] = BASE.S;
  g[7][7] = BASE.x;
  g[7][8] = BASE.x;
  g.splice(16, 1);
  return g;
};

export type Pose = "raise" | "strike";

export const compose = (tiers: Tiers, pose: Pose): Grid => {
  const out = blank(34, 32);
  blit(out, dwarfOnly(tiers), 0, 8);
  const pick = item("pickaxe", tiers.pickaxe);
  if (pose === "strike") blit(out, rotateCW(pick), 12, 13);
  else blit(out, pick, 12, 1);
  return out;
};
