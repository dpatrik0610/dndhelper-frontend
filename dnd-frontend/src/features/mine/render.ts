import { dwarfParts, type GearSlot, item, SETS, sleeper } from "@features/mine/art/gear";
import { type Grid, hex, mix, raster, tint, upscale } from "@features/mine/art/pixel";
import { FORGE_H, FORGE_LEVELS, FORGE_SPOTS, forgeSprite } from "@features/mine/art/forge";
import { HOUSE_H, HOUSE_LEVELS, houseSprite } from "@features/mine/art/house";
import { COIN, DIAMOND_GRID } from "@features/mine/art/materials";
import { captainSprite, gnomeSprite, merchantSprite, priestSprite, smithSprite, traderSprite, wickSprite } from "@features/mine/art/npcs";
import { petSprite, zGlyph } from "@features/mine/art/pets";
import { bombSprite, chestSprite, cracks, enemySprite, MAGMA_WORM_SEGMENT, oreTile, stoneTile, wyrmSprite } from "@features/mine/art/world";
import {
  BEDROCK,
  BLESSING_KEYS,
  blessed,
  BOLT_MS,
  CAMP,
  CHEST,
  CHESTS,
  GRAB_MS,
  GRAB_NEED,
  bombCell,
  BOMB_RADIUS,
  isWyrm,
  exposedWormPart,
  magmaWormParts,
  type Monster,
  MONSTER_SCALE,
  LOB_WINDUP_MS,
  throws,
  breathCells,
  BREATH_MS,
  ELEMENTAL_KIND,
  WYRM_W,
  WYRM_H,
  WYRM_SPIT_WINDUP,
  playerPos,
  warded,
  WARD_RADIUS,
  WARD_SET,
  stretch,
  isZombie,
  KINDS,
  ROT_RANGE,
  GEODE_SHELL,
  geodeCenter,
  isGeode,
  DIAMOND_CELL,
  GILDED_CHEST,
  IRON_CHEST,
  isChest,
  nearMotherlode,
  drawPos,
  dwarfPose,
  type Game,
  hpOf,
  LEDGER,
  MIMIC,
  lightRadius,
  CHARTED,
  torchRange,
  LIFT_LIGHT,
  frostVentCells,
  trapCycle,
  dashCooldown,
  dashColor,
  encumbered,
  burden,
  OVERLOADED,
  GOLEM_KIND,
  SLAM_RANGE,
  SLAM_WINDUP_MS,
  OPEN,
  ORE0,
  oreOf,
  PET_LIGHT,
  SWORD_SWING_MS,
  SEAL,
  stationAt,
  T,
} from "@features/mine/engine";
import { compact, hpColor } from "@features/mine/mine";
import { christmasTree, HARBOR_LIGHTS, harbor, islandBack, islandGround, islandLights, islandNear, islandSky, LANDMARKS, snowfall } from "@features/mine/scenery";
import { COSMIC_FIRE, drawBurn, drawByeshkDash, drawCleave, drawConstellation, drawDash, drawFireTail, drawImpact, drawStatus, glow, spark } from "@features/mine/vfx";

const CRACK_ALL = cracks(4);
const CRACK = CRACK_ALL.map((_, n) => CRACK_ALL[(n % 4) * 7 + Math.floor(n / 4)]);

const canvasCache = new WeakMap<Grid, HTMLCanvasElement>();
const gridCache = new Map<string, Grid>();
const partsCache = new Map<string, ReturnType<typeof dwarfParts>>();

const shrink = (grid: Grid, k: number): Grid =>
  Array.from({ length: Math.max(1, Math.round(grid.length * k)) }, (_, y) =>
    Array.from({ length: Math.max(1, Math.round(grid[0].length * k)) }, (_, x) => grid[Math.floor(y / k)][Math.floor(x / k)]),
  );

const HAND_X = 14;
const HAND_Y = 13;
const GRIP_X = 3;
const GRIP_Y = 12;
const HEAD_DX = 6;
const HEAD_DY = -9;
const PICK_REST = -0.55;
const RAISE_MS = 40;
const STRIKE_MS = 70;
const SETTLE_MS = 150;

const GEAR_ANCHORS: [GearSlot, number, number][] = [
  ["helm", 8, 2],
  ["charm", 8, 12],
  ["gauntlets", 1, 14],
  ["gauntlets", 14, 14],
  ["satchel", 11, 16],
  ["boots", 8, 19],
];

const AURA: Record<number, { rgb: number[]; color: string; alt: string }> = {
  6: { rgb: [200, 140, 255], color: "#d9b8ff", alt: "#f0a8ff" },
  7: { rgb: [255, 150, 50], color: "#ffd23f", alt: "#ff7a2a" },
  8: { rgb: [200, 230, 255], color: "#ffffff", alt: "#bfe6ff" },
  9: { rgb: [215, 15, 54], color: "#ff88a0", alt: "#bc1034" },
  10: { rgb: [133, 153, 255], color: "#f4f3ff", alt: "#a493ff" },
};

const wave = (now: number, seed: number, period: number) => (((now + seed * 7919) % period) + period) % period / period;

function gearAura(ctx: CanvasRenderingContext2D, x: number, y: number, tier: number, now: number, seed: number) {
  const a = AURA[tier];
  const flick = tier === 7 ? 0.75 + 0.25 * Math.sin(now / 70 + seed) * Math.sin(now / 23 + seed) : 1;
  const pulse = tier >= 9 ? 0.75 + 0.25 * Math.sin(now / 240 + seed) : 1;
  glow(ctx, x, y, tier >= 9 ? 14 : tier === 7 ? 11 : 9, a.rgb, (tier >= 9 ? 0.21 : tier === 7 ? 0.16 : 0.08) * flick * pulse);
}

function gearSparks(ctx: CanvasRenderingContext2D, x: number, y: number, tier: number, now: number, seed: number) {
  const a = AURA[tier];
  if (tier === 6 || tier === 7) {
    for (let k = 0; k < (tier === 7 ? 3 : 1); k++) {
      const t = wave(now, seed * 3 + k, tier === 7 ? 900 + k * 130 : 2400);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = t < 0.4 ? a.color : a.alt;
      ctx.fillRect(Math.round(x + Math.sin(t * 7 + k * 2 + seed) * 3), Math.round(y - t * (tier === 7 ? 14 : 10)), 1, 1);
    }
  } else if (tier === 8) {
    const t = wave(now, seed, 1700);
    if (t < 0.12) {
      ctx.globalAlpha = 1 - t / 0.12;
      ctx.fillStyle = a.color;
      ctx.fillRect(Math.round(x) - 2, Math.round(y), 5, 1);
      ctx.fillRect(Math.round(x), Math.round(y) - 2, 1, 5);
    }
  } else if (tier === 9) {
    for (let k = 0; k < 3; k++) {
      const t = wave(now, seed * 3 + k, 930 + k * 170);
      const sx = x + Math.sin(t * 4 + seed + k * 2) * (4 + t * 8);
      const sy = y + 3 - t * (13 + k * 2);
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.86;
      ctx.fillStyle = a.alt;
      ctx.fillRect(Math.round(sx) - 1, Math.round(sy) + 1, 3, 3);
      ctx.fillStyle = a.color;
      spark(ctx, sx, sy, k === 0 ? 2 : 1);
    }
  } else if (tier === 10) {
    for (let k = 0; k < 2; k++) {
      const t = wave(now, seed * 5 + k * 3, 1300 + k * 400);
      if (t > 0.35) continue;
      ctx.globalAlpha = Math.sin((t / 0.35) * Math.PI);
      ctx.fillStyle = k ? a.alt : a.color;
      const ang = seed * 2.4 + k * 2.1 + Math.floor(now / (1300 + k * 400));
      spark(ctx, x + Math.cos(ang) * 9, y + Math.sin(ang) * 7, k === 0 ? 2 : 1);
    }
  }
  ctx.globalAlpha = 1;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

export function pickSwing(e: number, heavy: boolean, cleaving = false) {
  const raised = cleaving ? -1.85 : heavy ? -1.6 : -1.25;
  const hit = cleaving ? 1.55 : heavy ? 1.1 : 0.6;
  if (e < 0 || e >= RAISE_MS + STRIKE_MS + SETTLE_MS) return { active: false, off: PICK_REST, trail: false, spark: false };
  if (e < RAISE_MS) return { active: true, off: lerp(PICK_REST, raised, e / RAISE_MS), trail: false, spark: false };
  if (e < RAISE_MS + STRIKE_MS) {
    const t = (e - RAISE_MS) / STRIKE_MS;
    return { active: true, off: lerp(raised, hit, cleaving ? t * t * (3 - 2 * t) : t * t), trail: true, spark: heavy && t > 0.7 };
  }
  const t = (e - RAISE_MS - STRIKE_MS) / SETTLE_MS;
  return { active: true, off: lerp(hit, PICK_REST, 1 - (1 - t) ** 3), trail: false, spark: heavy && t < 0.3 };
}

const cached = (key: string, make: () => Grid) => {
  let g = gridCache.get(key);
  if (!g) {
    g = make();
    gridCache.set(key, g);
  }
  return g;
};

export const oreIcon = (i: number) => cached(`icon${i}`, () => oreTile(i, Math.floor(i / 2) + 1));

export const FINE = 2;

export const toCanvas = (grid: Grid) => {
  let c = canvasCache.get(grid);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = grid[0]?.length || 1;
  c.height = grid.length;
  const x = c.getContext("2d");
  if (x)
    grid.forEach((row, y) => {
      row.forEach((col, i) => {
        if (!col) return;
        x.fillStyle = col;
        x.fillRect(i, y, 1, 1);
      });
    });
  canvasCache.set(grid, c);
  return c;
};

const LADDER: Grid = (() => {
  const w = "#7d5433";
  const W = "#a8784a";
  return Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) => (x === 3 || x === 12 ? w : x > 3 && x < 12 && y % 5 === 2 ? W : null)),
  );
})();

const torchGrid = (f: boolean, holy = false): Grid => {
  const Y = holy ? "#e0f8ff" : "#fff3a0";
  const O = holy ? "#7dd3fc" : "#ffd23f";
  const R = holy ? "#3b82f6" : "#ff8a2a";
  const w = "#6b4423";
  const W = "#8a5a30";
  const k = "#2a2a32";
  return [
    [null, f ? Y : null, null, null],
    [null, f ? O : Y, f ? null : O, null],
    [f ? R : O, Y, O, f ? null : R],
    [null, O, f ? R : O, null],
    [null, W, w, null],
    [k, W, w, k],
    [null, W, w, null],
    [null, W, w, null],
    [null, w, w, null],
  ];
};
export const TORCH = [torchGrid(false), torchGrid(true)];
export const HOLY_TORCH = [torchGrid(false, true), torchGrid(true, true)];

const sealTile = (depth: number): Grid => {
  const g = stoneTile(depth, 99).map((row) => row.map((c) => mix(c as string, "#000000", 0.35)));
  for (let x = 0; x < 16; x++) if (x % 4 !== 3) g[2][x] = "#c9a04a";
  for (const [x, y] of [
    [2, 6],
    [3, 7],
    [2, 8],
    [7, 5],
    [8, 6],
    [7, 7],
    [8, 8],
    [12, 6],
    [13, 7],
    [12, 8],
  ])
    g[y][x] = "#ffd77a";
  for (let x = 0; x < 16; x++) if (x % 4 !== 1) g[12][x] = "#c9a04a";
  return g;
};

const ledgerTile = (depth: number): Grid => {
  const g = stoneTile(depth, 77);
  const P = "#f4e2b8";
  const p = "#c9b07a";
  const k = "#6b4423";
  for (let y = 4; y < 12; y++)
    for (let x = 4; x < 12; x++) g[y][x] = x === 4 || y === 4 || x === 11 || y === 11 ? k : (x + y) % 5 ? P : p;
  for (const y of [6, 8, 10]) for (let x = 6; x < 10; x++) g[y][x] = "#8a6a4a";
  g[3][7] = "#ffe9a8";
  return g;
};

const geodeTile = (depth: number): Grid => {
  const g = stoneTile(depth, 91);
  const rim = "#3a2f48";
  const shell = "#6b5a80";
  const gems = ["#c9a6ff", "#7fe3ff", "#ff9ad5"];
  for (let y = 2; y < 14; y++)
    for (let x = 2; x < 14; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 5.8) continue;
      g[y][x] = d > 4.8 ? rim : d > 3.6 ? shell : gems[(x * 3 + y * 5) % 3];
    }
  for (const [x, y] of [
    [6, 6],
    [9, 8],
    [7, 9],
  ])
    g[y][x] = "#ffffff";
  return g;
};

const geodeSection = (depth: number, dx: number, dy: number): Grid => {
  const grid = stoneTile(depth, 91 + (dy + 2) * 5 + dx + 2);
  const crystal = ["#6e539c", "#9674cb", "#c9a6ff", "#e7d2ff", "#7fe3ff", "#ff9ad5"];
  for (let y = 0; y < T; y++)
    for (let x = 0; x < T; x++) {
      const gx = dx * T + x;
      const gy = dy * T + y;
      const angle = Math.atan2(gy - 7.5, gx - 7.5);
      const d = Math.hypot(gx - 7.5, gy - 7.5) + 1.5 * Math.sin(angle * 11);
      const facet = Math.floor((gx + gy + 80) / 8) * 5 + Math.floor((gy - gx + 80) / 11);
      if (d < 26) grid[y][x] = crystal[(facet + Math.floor(d / 5)) % crystal.length];
      else if (d < 29) grid[y][x] = "#4d3867";
      else if (d < 36) grid[y][x] = (gx + gy) % 4 === 0 ? "#8976a2" : "#6b5a80";
      else if (d < 39) grid[y][x] = "#3a2f48";
    }
  return grid;
};

function geodeGrid(g: Game, i: number, center: number) {
  if (g.map[i] !== GEODE_SHELL && g.map[i + 1] !== GEODE_SHELL)
    return cached(`geode${g.depth}`, () => geodeTile(g.depth));
  const dx = i % g.W - center % g.W;
  const dy = Math.floor(i / g.W) - Math.floor(center / g.W);
  return cached(`geode${g.depth}:${dx}:${dy}`, () => geodeSection(g.depth, dx, dy));
}

function drawMagmaWorm(ctx: CanvasRenderingContext2D, g: Game, m: Monster, ox: number, oy: number, now: number) {
  const parts = magmaWormParts(m);
  const fade = m.leaving ? Math.max(0, 1 - (g.now - m.leaving) / 900) : 1;
  const points = parts.map((part) => {
    const pos = drawPos(part);
    return {
      x: Math.round((pos.x + 0.5) * T + ox),
      y: Math.round((pos.y + 0.5) * T + oy),
      exposed: exposedWormPart(g, pos),
    };
  });
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.beginPath();
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a.exposed || !b.exposed) continue;
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#361314";
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#cf4422";
  ctx.stroke();
  ctx.restore();

  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    const { x, y, exposed } = points[i];
    if (!exposed) {
      ctx.globalAlpha = (0.25 + 0.1 * Math.sin(now / 140 + i)) * fade;
      ctx.fillStyle = "#ff7834";
      ctx.fillRect(x - 3, y, 4, 1);
      ctx.fillRect(x + 1, y - 1, 3, 1);
      ctx.globalAlpha = 1;
      continue;
    }
    const next = parts[i === 0 ? 1 : i - 1];
    const dx = i === 0 ? part.x - next.x : next.x - part.x;
    const dy = i === 0 ? part.y - next.y : next.y - part.y;
    const base = i === 0
      ? cached("magmaWormHead", () => enemySprite(m.def))
      : i === parts.length - 1
        ? cached("magmaWormTail", () => shrink(MAGMA_WORM_SEGMENT, 0.8))
        : MAGMA_WORM_SEGMENT;
    const sprite = g.now < m.flashUntil ? cached(`magmaWormFlash${i}`, () => tint(base, "#ffffff")) : base;
    const frame = toCanvas(sprite);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.drawImage(frame, -Math.floor(frame.width / 2), -Math.floor(frame.height / 2));
    ctx.restore();
  }
}

const diamondTile = (depth: number): Grid => {
  const g = stoneTile(depth, 93);
  for (const [y, row] of DIAMOND_GRID.entries())
    for (const [x, c] of row.entries()) if (c) g[y][x] = c;
  return g;
};

const FLAME = [".a.", ".a.", "aba", "aba", "abcba", "abcba", ".aba."];

const GRATE: Record<string, string> = { frost: "#6f90ab", geyser: "#a0402a", draft: "#4a4060" };
const PLUME: Record<string, string> = { frost: "200,240,255", geyser: "255,120,40", draft: "40,30,70" };
const FROST_PUFF = raster([
  ".......ooo.....",
  "...ooooomoo....",
  "..ommhmmmomoo..",
  ".omhhhhhmmmmoo.",
  "oommhmmmhmmmooo",
  ".oommmmmmmmooo.",
  "...oooooooo....",
], { o: "rgba(116,175,226,0.24)", m: "rgba(168,215,250,0.52)", h: "rgba(225,247,255,0.72)" });

function drawFrostBreeze(ctx: CanvasRenderingContext2D, g: Game, vent: number, ox: number, oy: number, progress: number, calm: boolean) {
  const center = (vent % g.W + 0.5) * T + ox;
  const floor = (Math.floor(vent / g.W) + 1) * T + oy;
  const strength = calm ? 1 : 0.7 + Math.sin(progress * Math.PI) * 0.3;
  const puff = toCanvas(FROST_PUFF);
  ctx.save();
  ctx.beginPath();
  for (const cell of frostVentCells(g, vent)) {
    ctx.rect((cell % g.W) * T + ox, Math.floor(cell / g.W) * T + oy, T, T);
  }
  ctx.clip();
  for (let k = 0; k < 12; k++) {
    const band = Math.floor(k / 2) % 3;
    const direction = k % 2 === 0 ? -1 : 1;
    const phase = wave(calm ? 0 : g.now, vent + k, 680 + band * 140);
    const x = center + direction * (2 + phase * (30 + band * 3));
    const y = floor - 5 - phase * (9 + band * 16);
    const width = 12 + phase * 16;
    const height = width * (puff.height / puff.width);
    ctx.globalAlpha = strength * (0.2 + Math.sin(phase * Math.PI) * 0.72);
    ctx.drawImage(puff, Math.round(x - width / 2), Math.round(y - height / 2), Math.round(width), Math.round(height));
  }
  ctx.restore();
}

function drawTraps(ctx: CanvasRenderingContext2D, g: Game, ox: number, oy: number, calm: boolean) {
  const now = calm ? 0 : g.now;
  for (const t of g.traps) {
    if (!g.seen[t.i]) continue;
    const X = (t.i % g.W) * T + ox;
    const Y = Math.floor(t.i / g.W) * T + oy;
    const floor = Y + T;
    const since = g.now - t.firedAt;
    const blink = Math.floor(now / 240) % 2 === 0;
    if (t.key === "spikes") {
      ctx.fillStyle = "rgba(120,110,100,0.55)";
      ctx.fillRect(X + 2, floor - 2, 12, 2);
      if (since < 500) {
        ctx.fillStyle = "#e8e2d6";
        for (let k = 0; k < 4; k++) {
          ctx.fillRect(X + 3 + k * 3, floor - 8, 1, 6);
          ctx.fillRect(X + 3 + k * 3, floor - 9, 1, 1);
        }
      }
    } else if (t.key === "tripwire" && !t.sprung) {
      ctx.fillStyle = "rgba(201,176,122,0.7)";
      ctx.fillRect(X, floor - 5, T, 1);
      ctx.fillRect(X, floor - 7, 1, 7);
      ctx.fillRect(X + T - 1, floor - 7, 1, 7);
    } else if (t.key === "bones" && !t.sprung) {
      ctx.fillStyle = "#e8dcc0";
      for (let k = 0; k < 5; k++) ctx.fillRect(X + 1 + k * 3, floor - 6 + (k % 2), 2, 1);
      ctx.fillRect(X + 7, floor - 4, 3, 3);
      ctx.fillStyle = "#1c1410";
      ctx.fillRect(X + 7, floor - 3, 1, 1);
      ctx.fillRect(X + 9, floor - 3, 1, 1);
    } else if (t.key === "magma") {
      ctx.fillStyle = Math.floor(now / 400 + t.i) % 2 ? "#ff6a2a" : "#ff8a3a";
      ctx.fillRect(X + 1, floor - 3, 14, 3);
      ctx.fillStyle = "#3a1a12";
      for (const k of [3, 7, 12]) ctx.fillRect(X + k, floor - 3, 1, 2);
      ctx.fillStyle = "#ffc065";
      for (let k = 0; k < 3; k++) {
        const rise = wave(now, t.i + k, 950 + k * 140);
        ctx.globalAlpha = 1 - rise;
        ctx.fillRect(X + 3 + k * 4, floor - 4 - Math.round(rise * 9), 1, 2);
      }
      ctx.globalAlpha = 1;
    } else if (t.key === "rune") {
      const armed = t.fireAt > 0;
      if (t.sprung && !armed) continue;
      ctx.fillStyle = armed ? (blink ? "#ff4a3a" : "#ffd23f") : "rgba(180,138,255,0.35)";
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        ctx.fillRect(Math.round(X + 7.5 + Math.cos(a) * 6), Math.round(floor - 3 + Math.sin(a) * 2), 1, 1);
      }
      ctx.fillRect(X + 7, floor - 4, 2, 2);
    } else if (t.key === "shards") {
      ctx.fillStyle = "rgba(201,214,255,0.6)";
      ctx.fillRect(X + 7, floor - 6, 2, 2);
      if (t.target >= 0) {
        const tx = (t.target % g.W) * T + ox;
        const ty = Math.floor(t.target / g.W) * T + oy + T;
        const left = Math.max(0, Math.min(1, (t.armedAt - g.now) / 700));
        ctx.fillStyle = `rgba(157,182,255,${blink ? 0.9 : 0.5})`;
        ctx.fillRect(tx + 2, ty - 1, 12, 1);
        ctx.fillRect(tx + 7, ty - 3, 2, 3);
        ctx.fillStyle = "#e8eeff";
        ctx.fillRect(tx + 7, ty - 4 - left * 3 * T, 2, 5);
      }
    } else if (GRATE[t.key]) {
      ctx.fillStyle = GRATE[t.key];
      ctx.fillRect(X + 3, floor - 2, 10, 2);
      ctx.fillStyle = "#1c1410";
      for (const k of [5, 8, 11]) ctx.fillRect(X + k, floor - 2, 1, 2);
      const cyc = trapCycle(g, t);
      if (cyc?.active && t.key === "frost") {
        drawFrostBreeze(ctx, g, t.i, ox, oy, cyc.progress, calm);
      } else if (cyc?.active) {
        const flick = 0.45 + 0.15 * Math.sin(now / 120 + t.i);
        ctx.fillStyle = `rgba(${PLUME[t.key]},${flick})`;
        if (t.key === "draft") {
          for (let k = 0; k < 10; k++) {
            const a = now / 150 + k * 0.63;
            ctx.fillRect(Math.round(X + 8 + Math.cos(a) * (6 + k * 3)), Math.round(floor - 8 - Math.sin(a) * (4 + k)), 2, 2);
          }
        } else {
          const plume = ctx.createLinearGradient(0, floor - 3 * T, 0, floor);
          plume.addColorStop(0, "transparent");
          plume.addColorStop(0.25, `rgba(${PLUME[t.key]},${flick})`);
          plume.addColorStop(1, "#d83b19");
          ctx.fillStyle = plume;
          ctx.fillRect(X + 3, floor - 3 * T, 10, 3 * T - 2);
          ctx.fillStyle = "#ffe595";
          for (let k = 0; k < 8; k++) {
            const rise = wave(now, t.i + k, 475 + k * 58);
            ctx.globalAlpha = 0.92 - rise * 0.65;
            ctx.fillRect(X + 5 + (k % 4) * 2, floor - 7 - Math.round(rise * 39), 1, 3 + (k % 3));
          }
          ctx.globalAlpha = 1;
        }
      } else if (cyc?.warn) {
        ctx.fillStyle = `rgba(${PLUME[t.key]},${blink ? 0.88 : 0.46})`;
        spark(ctx, X + 8, floor - 5, 2);
        ctx.fillRect(X + 4, floor - 9, 1, 2);
        ctx.fillRect(X + 11, floor - 11, 1, 2);
      }
    }
  }
}

function drawHazards(ctx: CanvasRenderingContext2D, g: Game, ox: number, oy: number) {
  for (const [i, until] of g.embers) {
    const X = (i % g.W) * T + ox;
    const floor = (Math.floor(i / g.W) + 1) * T + oy;
    const fade = Math.min(1, (until - g.now) / 800);
    for (let k = 0; k < 4; k++) {
      const lit = Math.floor(g.now / 90 + k * 3 + i) % 3;
      ctx.fillStyle = lit ? `rgba(255,138,42,${0.8 * fade})` : `rgba(255,214,90,${fade})`;
      ctx.fillRect(X + 2 + k * 4, floor - 2 - (lit ? 0 : 1), 2, lit ? 2 : 3);
    }
  }
  for (const m of g.monsters) {
    if (m.kind !== GOLEM_KIND || !m.slamAt || m.hp <= 0) continue;
    const left = Math.max(0, (m.slamAt - g.now) / SLAM_WINDUP_MS);
    const floor = (m.y + 1) * T + oy;
    ctx.fillStyle = `rgba(157,182,255,${0.35 + 0.45 * (1 - left) * (Math.floor(g.now / 80) % 2 ? 1 : 0.6)})`;
    ctx.fillRect((m.x - SLAM_RANGE) * T + ox, floor - 2, (SLAM_RANGE * 2 + 1) * T, 2);
  }
}

export function createRenderer(canvas: HTMLCanvasElement, overlay?: HTMLCanvasElement, calm = false) {
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const octx = overlay?.getContext("2d") ?? null;
  const words: { text: string; x: number; y: number; color: string; alpha: number; size: number }[] = [];
  const write = (text: string, x: number, y: number, color: string, alpha = 1, size = 8) =>
    words.push({ text, x, y, color, alpha, size });
  const flushWords = () => {
    const out = octx ?? ctx;
    const k = octx && overlay ? (overlay.width * FINE) / canvas.width : 1;
    if (octx && overlay) octx.clearRect(0, 0, overlay.width, overlay.height);
    out.textAlign = "center";
    for (const w of words) {
      out.font = `600 ${w.size * k}px "Pixelify Delve", "Pixelify Sans", monospace`;
      out.globalAlpha = w.alpha;
      out.fillStyle = "#000";
      out.fillText(w.text, (w.x + 1) * k, (w.y + 1) * k);
      out.fillStyle = w.color;
      out.fillText(w.text, w.x * k, w.y * k);
    }
    out.globalAlpha = 1;
    words.length = 0;
  };
  const dark = document.createElement("canvas");
  const dctx = dark.getContext("2d") as CanvasRenderingContext2D;

  const draw = (grid: Grid, x: number, y: number, flip = false, alpha = 1) => {
    const c = toCanvas(grid);
    ctx.globalAlpha = alpha;
    if (!flip) ctx.drawImage(c, Math.round(x), Math.round(y));
    else {
      ctx.save();
      ctx.translate(Math.round(x) + c.width, Math.round(y));
      ctx.scale(-1, 1);
      ctx.drawImage(c, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  const drawFine = (grid: Grid, x: number, y: number, flip = false) => {
    const c = toCanvas(grid);
    const w = c.width / FINE;
    const h = c.height / FINE;
    const X = Math.round(x * FINE) / FINE;
    const Y = Math.round(y * FINE) / FINE;
    if (!flip) ctx.drawImage(c, X, Y, w, h);
    else {
      ctx.save();
      ctx.translate(X + w, Y);
      ctx.scale(-1, 1);
      ctx.drawImage(c, 0, 0, w, h);
      ctx.restore();
    }
  };

  const label = (text: string, x: number, y: number, on: boolean) => write(text, x, y, on ? "#ffb347" : "#a59c8e");

  const forgeSmoke = (lv: number, cx: number, top: number, now: number) => {
    const fire = FORGE_LEVELS[lv - 1].look.fire;
    if (lv >= 3 && lv <= 7)
      for (let k = 0; k < 4; k++) {
        const p = (now / 2200 + k / 4) % 1;
        ctx.globalAlpha = (1 - p) * 0.35;
        ctx.fillStyle = "#968c96";
        ctx.fillRect(Math.round(cx - 1 + Math.sin(p * 5 + k) * 2 + p * 8), Math.round(top + FORGE_SPOTS.chimney - 2 - p * 22), 2, 2);
      }
    for (let k = 0; k < Math.max(0, lv - 3); k++) {
      const p = (now / (1100 + k * 173) + k * 0.37) % 1;
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = p < 0.5 ? fire[2] : fire[1];
      const y = lv >= 3 ? top + FORGE_SPOTS.chimney - 2 : top + FORGE_SPOTS.mouth;
      ctx.fillRect(Math.round(cx + Math.sin(p * 7 + k * 2) * 4), Math.round(y - p * 18), 1, 1);
    }
    ctx.globalAlpha = 1;
  };

  const smithy = (cx: number, gy: number, now: number, on: boolean) => {
    ctx.fillStyle = "#3e3a40";
    ctx.fillRect(cx - 28, gy - 30, 48, 30);
    ctx.fillStyle = "#2e2a30";
    for (let r = 5; r < 30; r += 5) ctx.fillRect(cx - 28, gy - 30 + r, 48, 1);
    for (let r = 0; r < 6; r++)
      for (let k = (r % 2) * 5; k < 48; k += 10) ctx.fillRect(cx - 28 + k, gy - 30 + r * 5, 1, 5);
    for (let k = 0; k < 60; k++) {
      const top = gy - 41 + Math.floor(k / 6);
      ctx.fillStyle = Math.floor(k / 4) % 2 ? "#4a3a2e" : "#3a2c22";
      ctx.fillRect(cx - 33 + k, top, 1, 4);
      ctx.fillStyle = "#1e1612";
      ctx.fillRect(cx - 33 + k, top + 4, 1, 1);
    }
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx - 31, gy - 37, 3, 37);
    ctx.fillRect(cx + 22, gy - 32, 3, 32);
    ctx.fillRect(cx + 22, gy - 30, 9, 1);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(cx + 25, gy - 29, 1, 2);
    ctx.fillRect(cx + 30, gy - 29, 1, 2);
    const sway = Math.round(Math.sin(now / 800) * 0.6);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx + 24 + sway, gy - 27, 9, 7);
    ctx.fillStyle = "#c8ccd4";
    ctx.fillRect(cx + 26 + sway, gy - 26, 5, 2);
    ctx.fillRect(cx + 28 + sway, gy - 24, 1, 3);

    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(cx - 25, gy - 25, 18, 1);
    ctx.fillStyle = "#8a8e96";
    ctx.fillRect(cx - 23, gy - 24, 5, 2);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx - 21, gy - 22, 1, 7);
    ctx.fillStyle = "#c8ccd4";
    ctx.fillRect(cx - 15, gy - 24, 1, 9);
    ctx.fillStyle = "#c9a04a";
    ctx.fillRect(cx - 17, gy - 22, 5, 1);
    ctx.fillStyle = "#8a8e96";
    ctx.fillRect(cx - 11, gy - 24, 3, 4);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx - 10, gy - 20, 1, 5);

    ctx.fillStyle = "#4a3020";
    ctx.fillRect(cx - 25, gy - 6, 1, 6);
    ctx.fillRect(cx - 16, gy - 6, 1, 6);
    ctx.fillRect(cx - 25, gy - 6, 10, 1);
    ctx.fillStyle = "#8a8478";
    for (let dy = -4; dy <= 4; dy++) {
      const w = Math.round(Math.sqrt(16 - Math.min(16, dy * dy)));
      ctx.fillRect(cx - 20 - w, gy - 10 + dy, 2 * w + 1, 1);
    }
    ctx.fillStyle = "#5a564e";
    const spin = (now / 400) % (Math.PI * 2);
    ctx.fillRect(Math.round(cx - 20 + Math.cos(spin) * 3), Math.round(gy - 10 + Math.sin(spin) * 3), 1, 1);
    ctx.fillRect(cx - 20, gy - 10, 1, 1);

    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(cx + 12, gy - 9, 8, 9);
    ctx.fillStyle = "#3a3a40";
    ctx.fillRect(cx + 12, gy - 7, 8, 1);
    ctx.fillRect(cx + 12, gy - 3, 8, 1);
    ctx.fillStyle = "#3a6a8a";
    ctx.fillRect(cx + 13, gy - 9, 6, 1);

    const ax = cx + 1;
    const ay = gy - 9;
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(ax + 2, ay + 7, 7, 2);
    ctx.fillStyle = "#4a4c56";
    ctx.fillRect(ax + 1, ay + 5, 9, 2);
    ctx.fillRect(ax + 3, ay + 2, 5, 3);
    ctx.fillStyle = "#6a6c76";
    ctx.fillRect(ax, ay, 11, 2);
    ctx.fillRect(ax + 11, ay, 2, 1);
    ctx.fillStyle = "#a8aab4";
    ctx.fillRect(ax, ay, 11, 1);
    const p = (now % 1300) / 1300;
    const struck = p < 0.12;
    ctx.fillStyle = struck || Math.floor(now / 200) % 3 ? "#ff8a2a" : "#ffd23f";
    ctx.fillRect(ax + 4, ay - 1, 4, 1);

    drawFine(cached("smith", smithSprite), cx - 11, gy - 15);
    const hx = cx - 2;
    ctx.fillStyle = "#6b4423";
    if (struck) {
      for (let k = 0; k < 6; k++) ctx.fillRect(hx + k, gy - 5 - k, 1, 1);
      ctx.fillStyle = "#5a5c66";
      ctx.fillRect(hx + 5, gy - 13, 3, 3);
    } else {
      ctx.fillRect(hx, gy - 13, 1, 8);
      ctx.fillStyle = "#5a5c66";
      ctx.fillRect(hx - 2, gy - 16, 5, 3);
    }
    if (p < 0.25)
      for (let k = 0; k < 5; k++) {
        const t = p / 0.25;
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = k % 2 ? "#ffd23f" : "#ff8a2a";
        ctx.fillRect(Math.round(ax + 6 + (k - 2) * 3 * t), Math.round(ay - 2 - (4 + k) * t + 6 * t * t), 1, 1);
      }
    ctx.globalAlpha = 1;
    label("Thora's Smithy", cx - 4, gy - 48, on);
  };

  const campBackdrop = (g: Game, ox: number, oy: number, VW: number, VH: number, flick: boolean, winter: boolean) => {
    const gy = CAMP.ground * T + oy;
    const near = stationAt(g, winter);
    islandSky(ctx, g.now, ox, gy, VW);
    islandBack(ctx, g.now, ox, gy, VW);
    islandGround(ctx, g.now, ox, gy, VW, VH, winter);
    islandNear(ctx, g.now, ox, gy, VW);
    harbor(ctx, g.now, ox, gy, VW, VH);
    if (winter) {
      const tx = CAMP.christmas * T + 8 + ox;
      christmasTree(ctx, tx, gy, VW);
      if (near === "christmas") label("Christmas calendar", tx, gy - 59, true);
    }
    const mx0 = CAMP.ship * T + 8 + ox;
    const morg = cached("captain", captainSprite);
    drawFine(morg, mx0 - 9, gy - morg.length / FINE - (Math.floor(g.now / 1500) % 6 === 0 ? 1 : 0), g.player.x > CAMP.ship);
    label("Captain Morg", mx0, gy - 26, near === "ship");
    const px = (g.player.x + 0.5) * T;
    for (const l of LANDMARKS) if (Math.abs(px - l.x) < 26) label(l.name, l.x + ox, gy - l.y, false);

    const hx = CAMP.lift * T + 8 + ox - 15;
    ctx.fillStyle = "#050308";
    ctx.fillRect(hx + 4, gy, 22, VH - gy);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(hx, gy - 52, 3, 52);
    ctx.fillRect(hx + 27, gy - 52, 3, 52);
    ctx.fillRect(hx - 2, gy - 54, 34, 3);
    ctx.fillStyle = "#8a5a30";
    ctx.fillRect(hx + 10, gy - 62, 10, 10);
    ctx.fillStyle = "#3a2414";
    ctx.fillRect(hx + 13, gy - 59, 4, 4);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(hx + 7, gy - 51, 1, 50);
    ctx.fillRect(hx + 22, gy - 51, 1, 50);
    ctx.fillStyle = "#a8784a";
    ctx.fillRect(hx + 3, gy - 1, 24, 2);
    label("Lift", hx + 15, gy - 66, near === "lift");
    const wick = cached("wick", wickSprite);
    drawFine(wick, hx - 16, gy - wick.length / FINE - (Math.floor(g.now / 900) % 5 === 0 ? 1 : 0));
    if (near === "lift") write("Old Wick", hx - 10, gy - wick.length / FINE - 4, "#ffb347", 1, 6);

    const lv = g.forgeLevel;
    const ft = lv >= 7 ? Math.floor(g.now / 150) % 20 : 0;
    const forge = cached(`forge${lv}${flick}${ft}`, () => forgeSprite(lv, flick, ft));
    const fx = CAMP.forge * T + ox - FORGE_SPOTS.x + 1;
    const fy = gy - FORGE_H;
    draw(forge, fx, fy);
    forgeSmoke(lv, fx + FORGE_SPOTS.x, fy, g.now);
    label("Forge", fx + FORGE_SPOTS.x, fy + (lv >= 3 ? FORGE_SPOTS.chimney - 8 : FORGE_SPOTS.hood - 4), near === "forge");

    smithy(CAMP.smith * T + 8 + ox, gy, g.now, near === "smith");

    const sx = CAMP.shop * T + 8 + ox - 16;
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(sx, gy - 30, 2, 30);
    ctx.fillRect(sx + 30, gy - 30, 2, 30);
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 ? "#e8dcc0" : "#3d7a4a";
      ctx.fillRect(sx - 2 + k * 6, gy - 34, 6, 5);
    }
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(sx, gy - 10, 32, 3);
    drawFine(cached("gnome", gnomeSprite), sx + 10, gy - 15 - (Math.floor(g.now / 160) % 6 === 0 ? 1 : 0));
    label("Pip's Menagerie", sx + 16, gy - 38, near === "shop");

    const mx = CAMP.market * T + 8 + ox - 20;
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(mx, gy - 34, 2, 34);
    ctx.fillRect(mx + 38, gy - 34, 2, 34);
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k % 2 ? "#e8dcc0" : "#8a2a2a";
      ctx.fillRect(mx - 3 + k * 6, gy - 38, 6, 5);
      ctx.fillRect(mx - 3 + k * 6 + 1, gy - 33, 4, 1 + (k % 2));
    }
    drawFine(cached("merchant", merchantSprite), mx + 13, gy - 26 - (Math.floor(g.now / 1300) % 5 === 0 ? 1 : 0));
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(mx, gy - 12, 40, 3);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(mx + 2, gy - 9, 36, 9);
    for (const [cx, col] of [
      [mx + 4, "#c8743a"],
      [mx + 10, "#a9b0b5"],
      [mx + 28, "#f2c14e"],
    ] as const) {
      ctx.fillStyle = col;
      ctx.fillRect(cx, gy - 15, 5, 3);
      ctx.fillRect(cx + 1, gy - 16, 3, 1);
    }
    ctx.fillStyle = "#8a8e96";
    ctx.fillRect(mx + 34, gy - 22, 1, 10);
    ctx.fillRect(mx + 31, gy - 22, 7, 1);
    ctx.fillRect(mx + 30, gy - 19, 3, 1);
    ctx.fillRect(mx + 36, gy - 18, 3, 1);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(mx + 40, gy - 31, 6, 1);
    draw(cached("coin", () => COIN), mx + 38, gy - 34);
    label("Hesk's Market", mx + 20, gy - 42, near === "market");

    const hl = Math.max(1, Math.min(HOUSE_LEVELS.length, g.houseLevel));
    const spots = HOUSE_LEVELS[hl - 1].spots;
    const hx0 = CAMP.house * T + 8 + ox - spots.door;
    draw(cached(`house${hl}`, () => houseSprite(hl)), hx0, gy - HOUSE_H);
    if (spots.smoke)
      for (let k = 0; k < 4; k++) {
        const p = (g.now / 2600 + k / 4) % 1;
        ctx.globalAlpha = (1 - p) * 0.3;
        ctx.fillStyle = "#968c96";
        ctx.fillRect(Math.round(hx0 + spots.smoke[0] + Math.sin(p * 5 + k) * 2 + p * 6), Math.round(gy - HOUSE_H + spots.smoke[1] - p * 20), 2, 2);
      }
    ctx.globalAlpha = 1;
    label("Home", hx0 + spots.door, gy - HOUSE_H + spots.top - 6, near === "house");

    const cx = CAMP.church * T + 8 + ox;
    const bx = cx - 18;
    ctx.fillStyle = "#4a4458";
    ctx.fillRect(bx, gy - 30, 44, 30);
    ctx.fillStyle = "#3a3448";
    for (let r = 5; r < 30; r += 5) ctx.fillRect(bx, gy - 30 + r, 44, 1);
    for (let r = 0; r < 6; r++)
      for (let k = (r % 2) * 4; k < 44; k += 8) ctx.fillRect(bx + k, gy - 30 + r * 5, 1, 5);
    for (let k = 0; k < 12; k++) {
      ctx.fillStyle = k === 0 ? "#5a3a4a" : "#2e2030";
      ctx.fillRect(bx - 3 + 2 * k, gy - 31 - k, 50 - 4 * k, 1);
    }
    ctx.fillStyle = "#544e64";
    ctx.fillRect(bx - 6, gy - 60, 14, 60);
    ctx.fillStyle = "#3a3448";
    for (let r = 4; r < 60; r += 5) ctx.fillRect(bx - 6, gy - 60 + r, 14, 1);
    ctx.fillStyle = "#16121e";
    ctx.fillRect(bx - 3, gy - 55, 8, 9);
    const ring = Math.round(Math.sin(g.now / 500) * (near === "church" ? 1 : 0.4));
    ctx.fillStyle = "#c9a04a";
    ctx.fillRect(bx - 1 + ring, gy - 53, 4, 4);
    ctx.fillRect(bx - 2 + ring, gy - 50, 6, 1);
    for (let k = 0; k < 9; k++) {
      ctx.fillStyle = "#2e2030";
      ctx.fillRect(bx - 7 + k, gy - 61 - k, 16 - 2 * k, 1);
    }
    ctx.fillStyle = "#e8c060";
    ctx.fillRect(bx, gy - 75, 2, 7);
    ctx.fillRect(bx - 2, gy - 73, 6, 2);
    const rose = ["#c84a6a", "#4a8ac8", "#e8c060", "#6ac86a"];
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = dx * dx + dy * dy;
        if (d > 18) continue;
        ctx.fillStyle = d > 12 ? "#2a2234" : d < 2 ? "#fff3a0" : rose[(dx + 4 + (dy + 4) * 2) % 4];
        ctx.fillRect(cx + 4 + dx, gy - 21 + dy, 1, 1);
      }
    ctx.fillStyle = "#16121e";
    ctx.fillRect(cx + 1, gy - 11, 7, 11);
    ctx.fillRect(cx + 2, gy - 12, 5, 1);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx + 2, gy - 10, 5, 10);
    ctx.fillStyle = "#c9a04a";
    ctx.fillRect(cx + 5, gy - 6, 1, 1);
    drawFine(cached("priest", priestSprite), cx + 30, gy - 15 - (Math.floor(g.now / 1100) % 6 === 0 ? 1 : 0));
    label("Saltbell Chapel", cx + 4, gy - 80, near === "church");
  };

  return (g: Game, winter = false) => {
    const VW = canvas.width / FINE;
    const VH = canvas.height / FINE;
    ctx.setTransform(FINE, 0, 0, FINE, 0, 0);
    if (dark.width !== VW || dark.height !== VH) {
      dark.width = VW;
      dark.height = VH;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#030206";
    ctx.fillRect(0, 0, VW, VH);

    const p = g.player;
    const fxNow = calm ? 0 : g.now;
    const pos = playerPos(g);
    const camX = (pos.x + 0.5) * T - VW / 2;
    const camY = pos.y * T - VH / 2;
    const quake = !calm && g.now < g.shakeUntil ? g.shakeMag : 0;
    const ox = -Math.round(camX) + Math.round((Math.random() - 0.5) * 2 * quake);
    const oy = -Math.round(camY) + Math.round((Math.random() - 0.5) * 2 * quake);
    const c0 = Math.max(0, Math.floor(camX / T));
    const c1 = Math.min(g.W - 1, Math.ceil((camX + VW) / T));
    const r0 = Math.max(0, Math.floor(camY / T));
    const r1 = Math.min(g.H - 1, Math.ceil((camY + VH) / T));
    const d = g.depth;
    const flick = Math.floor(g.now / 120) % 2 === 0;
    const lx = g.liftX * T + ox;
    const ly = (g.liftY + 1) * T + oy;

    const glints: number[] = [];
    if (g.camp) campBackdrop(g, ox, oy, VW, VH, flick, winter);
    else {
      const targetCenter = geodeCenter(g, g.target);
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const i = r * g.W + c;
          const cell = g.map[i];
          const center = geodeCenter(g, i);
          if (cell === LEDGER || cell === GILDED_CHEST || cell === DIAMOND_CELL) glints.push(i);
          const v = (c * 7 + r * 13) % 4;
          const chest = isChest(cell);
          const grid =
            cell === OPEN || chest
              ? cached(`w${d}-${v}`, () =>
                  stoneTile(d, v).map((row) => row.map((x) => mix(x as string, "#07060a", 0.74))),
                )
              : cell === BEDROCK
                ? cached(`b${d}-${v}`, () =>
                    stoneTile(d, v + 21).map((row) => row.map((x) => mix(x as string, "#000000", 0.62))),
                  )
                : cell === SEAL
                  ? cached(`seal${d}`, () => sealTile(d))
                  : cell === LEDGER
                    ? cached(`ledger${d}`, () => ledgerTile(d))
                    : isGeode(cell)
                      ? geodeGrid(g, i, center)
                      : cell === DIAMOND_CELL
                        ? cached(`diamond${d}`, () => diamondTile(d))
                      : oreOf(cell) >= 0
                      ? cached(`o${d}-${oreOf(cell)}`, () => oreTile(oreOf(cell), d))
                      : cached(`s${d}-${v}`, () => stoneTile(d, v + 11));
          draw(grid, c * T + ox, r * T + oy);
          if (chest) {
            const tier = Math.max(0, CHESTS.indexOf(cell));
            const box = cached(`chest${tier}`, () => chestSprite(tier));
            draw(box, c * T + ox, (r + 1) * T + oy - box.length);
          }
          if (cell !== OPEN && !chest) {
            const X = c * T + ox;
            const Y = r * T + oy;
            ctx.fillStyle = "rgba(0,0,0,0.55)";
            if (g.map[i + g.W] === OPEN) ctx.fillRect(X, Y + T - 2, T, 2);
            if (c > 0 && g.map[i - 1] === OPEN) ctx.fillRect(X, Y, 1, T);
            if (c < g.W - 1 && g.map[i + 1] === OPEN) ctx.fillRect(X + T - 1, Y, 1, T);
            ctx.fillStyle = "rgba(255,255,255,0.12)";
            if (r > 0 && g.map[i - g.W] === OPEN) ctx.fillRect(X, Y, T, 1);
          }
          if (g.ladders.has(i)) draw(LADDER, c * T + ox, r * T + oy);
          const hit = g.dmg.get(center);
          if (hit) {
            const age = g.now - hit.t;
            const jx = age < 120 ? (Math.floor(age / 40) % 2 ? 1 : -1) : 0;
            const pts = CRACK;
            const shown = Math.ceil(pts.length * Math.min(1, hit.d / hpOf(g, cell)));
            ctx.fillStyle = "rgba(10,8,12,0.85)";
            for (let k = 0; k < shown; k++) ctx.fillRect(c * T + ox + pts[k][0] + jx, r * T + oy + pts[k][1], 1, 1);
            if (age < 160) {
              ctx.fillStyle = `rgba(255,240,210,${0.35 * (1 - age / 160)})`;
              ctx.fillRect(c * T + ox, r * T + oy, T, T);
            }
          }
        }

      const bar = (i: number) => {
        const cell = g.map[i];
        const hp = hpOf(g, cell);
        const left = 1 - (g.dmg.get(geodeCenter(g, i))?.d ?? 0) / hp;
        const X = (i % g.W) * T + ox + 1;
        const Y = Math.floor(i / g.W) * T + oy + 1;
        ctx.fillStyle = "rgba(0,0,0,0.8)";
        ctx.fillRect(X, Y, T - 2, 3);
        ctx.fillStyle = hpColor(left);
        ctx.fillRect(X + 1, Y + 1, Math.max(1, Math.round((T - 4) * left)), 1);
      };
      for (const i of g.dmg.keys()) if (i !== targetCenter && g.map[i] !== OPEN) bar(i);
      if (g.target >= 0) {
        const cell = g.map[g.target];
        const o = oreOf(cell);
        const name =
          cell === SEAL
            ? "Rune seal"
            : cell === LEDGER
              ? "Ledger page"
              : cell === GILDED_CHEST
                ? "Gilded chest"
                : cell === IRON_CHEST
                  ? "Iron chest"
                  : cell === CHEST || cell === MIMIC
                    ? "Chest"
                    : isGeode(cell)
                      ? "Geode"
                      : cell === DIAMOND_CELL
                        ? "Diamond"
                      : o >= 0
                  ? g.oreNames[o]
                  : "Stone";
        bar(g.target);
        write(
          `${name} · hardness ${compact(hpOf(g, cell))}`,
          (g.target % g.W) * T + ox + T / 2,
          Math.floor(g.target / g.W) * T + oy - 3,
          o >= 0 || cell === LEDGER || isGeode(cell) || cell === DIAMOND_CELL || isChest(cell) ? "#ffd77a" : "#d6d0c4",
          1,
          6,
        );
      }
      const brackets = (i: number, alpha: number) => {
        const X = (i % g.W) * T + ox;
        const Y = Math.floor(i / g.W) * T + oy;
        ctx.fillStyle = `rgba(255,232,160,${(Math.floor(g.now / 260) % 2 ? 0.95 : 0.6) * alpha})`;
        for (const [a, b] of [
          [0, 0],
          [T - 3, 0],
          [0, T - 1],
          [T - 3, T - 1],
        ])
          ctx.fillRect(X + a, Y + b, 3, 1);
        for (const [a, b] of [
          [0, 0],
          [T - 1, 0],
          [0, T - 3],
          [T - 1, T - 3],
        ])
          ctx.fillRect(X + a, Y + b, 1, 3);
      };
      if (g.target >= 0) brackets(g.target, 1);
      for (const i of g.splash) brackets(i, 0.45);
      for (const i of g.torches) {
        const torch = g.holyTorches.has(i) ? HOLY_TORCH : TORCH;
        draw(torch[flick ? 1 : 0], (i % g.W) * T + ox + 6, Math.floor(i / g.W) * T + oy + 5);
      }
      drawTraps(ctx, g, ox, oy, calm);
      drawHazards(ctx, g, ox, oy);
      if (g.trader >= 0) {
        const moss = cached("moss", traderSprite);
        const X = (g.trader % g.W) * T + ox + 8 - Math.floor(moss[0].length / FINE / 2);
        const Y = (Math.floor(g.trader / g.W) + 1) * T + oy - moss.length / FINE;
        drawFine(moss, X, Y - (Math.floor(g.now / 700) % 4 === 0 ? 1 : 0));
        if (stationAt(g) === "trader") write("Moss", X + moss[0].length / FINE / 2, Y - 4, "#ffb347", 1, 6);
      }

      ctx.fillStyle = "#4a3020";
      ctx.fillRect(lx - 6, oy, 1, ly - oy - 3);
      ctx.fillRect(lx + 21, oy, 1, ly - oy - 3);
      ctx.fillStyle = "#7d5433";
      ctx.fillRect(lx - 8, ly - 3, 32, 3);
      ctx.fillStyle = "#a8784a";
      ctx.fillRect(lx - 8, ly - 3, 32, 1);
      draw(TORCH[flick ? 0 : 1], lx + 22, ly - 26);
    }

    for (const m of g.monsters) {
      if (m.wormBody) {
        drawMagmaWorm(ctx, g, m, ox, oy, fxNow);
        continue;
      }
      const mp = drawPos(m);
      if (isWyrm(m)) {
        const flap = m.awake && Math.floor(fxNow / 260) % 2 === 0;
        const base = cached(`wyrm${flap ? 1 : 0}`, () => wyrmSprite(flap));
        const flash = g.now < m.flashUntil;
        const winding = m.windupUntil > g.now;
        const spitting = m.slamAt > g.now;
        const shown = flash
          ? cached(`wyrmf${flap ? 1 : 0}`, () => tint(base, "#ffffff"))
          : winding && (calm || Math.floor(fxNow / 180) % 2)
            ? cached(`wyrmw${flap ? 1 : 0}`, () => tint(base, "#ff8a6a"))
            : base;
        const left = p.x + 0.5 < mp.x + WYRM_W / 2;
        const w = shown[0].length;
        const h = shown.length;
        const bx = mp.x * T + ox + (WYRM_W * T - w) / 2 + (g.now < m.lungeUntil ? (left ? -4 : 4) : 0);
        const bob = m.awake ? Math.round(Math.sin(fxNow / 300) * 2) : 0;
        const by = (mp.y + 1) * T - h + oy + bob;
        draw(shown, bx, by, left);
        if (spitting) {
          const charge = Math.max(0, 1 - (m.slamAt - g.now) / WYRM_SPIT_WINDUP);
          const mx = left ? bx + 3 : bx + w - 3;
          const my = by + 17;
          glow(ctx, mx, my, 10 + charge * 13, [255, 70, 22], 0.18 + charge * 0.36);
          ctx.fillStyle = "#a72518";
          spark(ctx, mx, my, 3 + Math.round(charge * 4));
          ctx.fillStyle = "#fff0a8";
          spark(ctx, mx, my, 1 + Math.round(charge * 2));
          for (let k = 0; k < 6; k++) {
            const angle = fxNow / 360 + k * Math.PI / 3;
            const r = 12 - charge * 6;
            ctx.fillStyle = k % 2 ? "#ff6632" : "#ffc76b";
            ctx.fillRect(Math.round(mx + Math.cos(angle) * r), Math.round(my + Math.sin(angle) * r), 2, 1);
          }
        }
        if (winding || spitting) write("!", bx + w / 2, by - 6, "#ff5a4a", 1, 11);
        if (m.awake) {
          const barW = WYRM_W * T;
          const barX = mp.x * T + ox;
          const barY = by - 14;
          write("Ashen Wyrm", barX + barW / 2, barY - 4, "#ffd77a", 1, 8);
          ctx.fillStyle = "#1a0a0a";
          ctx.fillRect(barX, barY, barW, 3);
          ctx.fillStyle = "#e0503a";
          ctx.fillRect(barX, barY, Math.max(1, Math.round((barW * m.hp) / m.maxHp)), 3);
        }
        continue;
      }
      const ek = `${m.kind}g${m.gen}${m.rare ? "r" : ""}`;
      const sprite = cached(`e${ek}`, () => {
        const big = upscale(enemySprite(m.def), MONSTER_SCALE[m.kind] ?? 1);
        return m.gen ? shrink(big, 0.7 ** m.gen) : big;
      });
      const flash = g.now < m.flashUntil;
      const body = flash ? cached(`ef${ek}`, () => tint(sprite, "#ffffff")) : sprite;
      const w = body[0].length;
      const h = body.length;
      const lunge = g.now < m.lungeUntil ? (p.x < m.x ? -3 : 3) : 0;
      const bob =
        m.kind === 5 || m.kind === ELEMENTAL_KIND
          ? -4 + Math.round(Math.sin(g.now / (m.kind === 5 ? 160 : 110)) * 2)
          : Math.floor(g.now / 200) % 2
            ? 0
            : -1;
      const hidden = m.kind === 6 && Math.abs(m.x - p.x) > 2 ? 0.14 : 1;
      const winding = m.windupUntil > g.now;
      const fade = m.leaving ? Math.max(0, 1 - (g.now - m.leaving) / 900) : 1;
      const coil = winding ? (p.x < m.x ? 2 : -2) : 0;
      const shownBody = winding && (calm || Math.floor(fxNow / 180) % 2) ? cached(`ew${ek}`, () => tint(sprite, "#ff8a6a")) : body;
      const feet = (mp.y + 1) * T + oy + bob;
      const center = (mp.x + 0.5) * T + ox + lunge + coil;
      draw(shownBody, center - w / 2, feet - h, p.x > m.x, hidden * fade);
      if (hidden * fade > 0.5) {
        if (g.now < m.burnUntil && m.kind !== ELEMENTAL_KIND) drawBurn(ctx, center, feet, w, h, fxNow + m.cell, calm);
        if (g.now < m.slowUntil) drawStatus(ctx, "slow", center, feet, fxNow);
      }
      if (throws(m) && m.throwAt > g.now && hidden * fade > 0.5) {
        const k = 1 - (m.throwAt - g.now) / LOB_WINDUP_MS;
        const side = p.x > m.x ? -1 : 1;
        const hx = Math.round(mp.x * T + ox + 8 + side * (5 - k * 2) + lunge + coil);
        const hy = Math.round((mp.y + 1) * T + oy + bob - 7 - k * 12);
        ctx.fillStyle = "#e8e0d0";
        ctx.fillRect(hx - side * 2, hy + 3, 2, Math.max(1, Math.round(4 + k * 6)));
        ctx.fillStyle = "#1a1418";
        ctx.fillRect(hx - 2, hy - 2, 5, 5);
        ctx.fillStyle = "#4a4250";
        ctx.fillRect(hx - 1, hy - 1, 2, 2);
        ctx.fillStyle = Math.floor(g.now / 70) % 2 ? "#ffd23f" : "#ff6a2a";
        ctx.fillRect(hx + 1, hy - 4, 1, 2);
      }
      if (m.kind === ELEMENTAL_KIND && (winding || m.breathUntil > g.now)) {
        const cells = breathCells(g, m);
        const left = 1 - Math.max(0, m.breathUntil - g.now) / BREATH_MS;
        cells.forEach((i, k) => {
          const X = (i % g.W) * T + ox;
          const Y = Math.floor(i / g.W) * T + oy;
          if (winding) {
            ctx.globalAlpha = 0.25 + 0.25 * (Math.floor(g.now / 90) % 2);
            ctx.strokeStyle = "#ff6a2a";
            ctx.setLineDash([2, 2]);
            ctx.strokeRect(X + 0.5, Y + 0.5, T - 1, T - 1);
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
            return;
          }
          const fl = (g.now / 40 + k * 3) | 0;
          const hgt = 10 - k * 2 + (fl % 3);
          ctx.globalAlpha = 0.9 * (1 - left * 0.6);
          ctx.fillStyle = "#c22a1a";
          ctx.fillRect(X, Y + (T - hgt) / 2, T, hgt);
          ctx.fillStyle = "#ff8a2a";
          ctx.fillRect(X, Y + (T - hgt) / 2 + 2, T, Math.max(2, hgt - 4));
          ctx.fillStyle = "#fff3a0";
          ctx.fillRect(X, Y + T / 2 - 1, T - k * 4, 2);
          ctx.fillStyle = "rgba(230,220,210,0.55)";
          for (let s = 0; s < 3; s++) ctx.fillRect(X + ((fl * 5 + s * 6) % T), Y + 3 + s * 5, 4, 1);
          ctx.globalAlpha = 1;
        });
      }
      if (m.ward > 0) {
        const cx = mp.x * T + T / 2 + ox;
        const cy = (mp.y + 1) * T - h / 2 + oy + bob;
        const r = Math.max(w, h) / 2 + 3 + Math.sin(g.now / 180);
        ctx.globalAlpha = hidden * fade;
        ctx.fillStyle = "rgba(120,210,255,0.12)";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = m.ward > 1 ? "rgba(160,230,255,0.85)" : "rgba(160,230,255,0.45)";
        ctx.setLineDash(m.ward > 1 ? [] : [3, 2]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      if (winding && isZombie(m)) {
        const left = Math.max(0, (m.windupUntil - g.now) / KINDS[m.kind].windup);
        ctx.beginPath();
        ctx.arc((mp.x + 0.5) * T + ox, (mp.y + 0.5) * T + oy, (ROT_RANGE + 0.5) * T * (1 - left * 0.6), 0, Math.PI * 2);
        ctx.globalAlpha = 0.25 + 0.5 * (1 - left);
        ctx.strokeStyle = "#c86aff";
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (winding) write("!", (mp.x + 0.5) * T + ox, (mp.y + 1) * T - h + oy - 6, isZombie(m) ? "#c86aff" : "#ff5a4a", 1, 11);
      if (m.hp < m.maxHp && hidden === 1) {
        const bx = mp.x * T + ox;
        const by = (mp.y + 1) * T - h + oy - 4;
        ctx.fillStyle = "#1a0a0a";
        ctx.fillRect(bx, by, 16, 2);
        ctx.fillStyle = "#e0503a";
        ctx.fillRect(bx, by, Math.max(1, Math.round((16 * m.hp) / m.maxHp)), 2);
      }
    }

    const ring = (i: number, color: string, alpha: number) => {
      ctx.beginPath();
      ctx.arc((i % g.W) * T + 8 + ox, Math.floor(i / g.W) * T + 8 + oy, (BOMB_RADIUS + 0.5) * T, 0, Math.PI * 2);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    for (const f of g.fuses) {
      const left = f.at - g.now;
      const blink = Math.floor(g.now / (left < 700 ? 70 : 180)) % 2 === 0;
      ring(f.i, "#ff5a3a", blink ? 0.7 : 0.3);
      const fx = (f.i % g.W) * T + ox + 4;
      const fy = Math.floor(f.i / g.W) * T + oy + 8;
      draw(cached("bomb", bombSprite), fx, fy);
      if (blink) {
        ctx.fillStyle = "#fff3a0";
        ctx.fillRect(fx + 6, fy - 1, 2, 2);
      }
    }
    if (g.bombArmed && !g.camp) {
      const at = bombCell(g);
      const h = g.hover;
      const hi = h ? Math.floor(h.y) * g.W + Math.floor(h.x) : -1;
      if (hi >= 0) {
        ring(hi, at >= 0 ? "#ffb347" : "#8a8494", 0.5 + 0.25 * Math.sin(g.now / 120));
        draw(cached("bomb", bombSprite), (hi % g.W) * T + ox + 4, Math.floor(hi / g.W) * T + oy + 8, false, at >= 0 ? 0.8 : 0.35);
      }
    }

    for (const b of g.bolts) {
      const bx = Math.round(b.x * T + ox);
      const by = Math.round(b.y * T + oy);
      drawFireTail(ctx, bx, by, b.vx, b.vy, b.big ? 27 : 14, fxNow, b.cosmic);
      if (b.big) {
        ctx.fillStyle = b.cosmic ? COSMIC_FIRE.shadow : "#c22a1a";
        ctx.fillRect(bx - 4, by - 2, 9, 5);
        ctx.fillRect(bx - 2, by - 4, 5, 9);
        ctx.fillRect(bx - 3, by - 3, 7, 7);
        ctx.fillStyle = b.cosmic ? COSMIC_FIRE.flame : "#ff6a2a";
        ctx.fillRect(bx - 2, by - 2, 5, 5);
        ctx.fillStyle = b.cosmic ? COSMIC_FIRE.core : "#fff3a0";
        ctx.fillRect(bx - 1, by - 1, 3, 3);
        continue;
      }
      ctx.fillStyle = "#ff8a2a";
      ctx.fillRect(bx - 2, by - 1, 5, 3);
      ctx.fillRect(bx - 1, by - 2, 3, 5);
      ctx.fillStyle = "#fff3a0";
      ctx.fillRect(bx - 1, by - 1, 3, 3);
    }
    for (const b of g.lobs) {
      const bx = Math.round(b.x * T + ox);
      const by = Math.round(b.y * T + oy);
      const spin = Math.floor(g.now / 60) % 4;
      ctx.fillStyle = "#1a1418";
      ctx.fillRect(bx - 2, by - 2, 5, 5);
      ctx.fillStyle = "#4a4250";
      ctx.fillRect(bx - 1, by - 1, 2, 2);
      ctx.fillStyle = spin % 2 ? "#ffd23f" : "#ff6a2a";
      ctx.fillRect(bx + [0, 2, 0, -3][spin], by + [-4, 0, 3, 0][spin], 1, 1);
    }
    for (const s of g.spits) {
      const sx = Math.round(s.x * T + ox);
      const sy = Math.round(s.y * T + oy);
      drawFireTail(ctx, sx, sy, s.vx, s.vy, 33, fxNow);
      ctx.fillStyle = "#8a1a10";
      ctx.fillRect(sx - 5, sy - 3, 11, 7);
      ctx.fillRect(sx - 3, sy - 5, 7, 11);
      ctx.fillStyle = "#ff5a2a";
      ctx.fillRect(sx - 3, sy - 3, 7, 7);
      ctx.fillStyle = "#fff3a0";
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    }

    const tiers = g.tiers;
    const auras: { x: number; y: number; tier: number; seed: number }[] = [];
    const px = pos.x * T + ox;
    const feet = (pos.y + 1) * T + oy;
    if (g.asleep) {
      draw(
        cached(`pick${tiers.pickaxe}`, () => item("pickaxe", tiers.pickaxe)),
        px + 13,
        feet - 16,
      );
      draw(
        cached(`sleep${JSON.stringify(tiers)}`, () => sleeper(tiers)),
        px,
        feet - 19,
      );
    } else {
      const hurt = g.now < p.hurtUntil;
      const pose = dwarfPose(g);
      const key = `d${JSON.stringify(tiers)}`;
      let parts = partsCache.get(key);
      if (!parts) {
        parts = dwarfParts(tiers);
        partsCache.set(key, parts);
      }
      const look = (grid: Grid, name: string) => (hurt ? cached(`${key}${name}hurt`, () => tint(grid, "#ff6a5a")) : grid);
      const face = pose.glance ? -p.face : p.face;
      const bx = (face < 0 ? px - 14 : px) + pose.lean * face;
      const top = feet - 20;
      const alpha = pose.flicker ? 0.45 : 1;
      if (encumbered(g)) {
        const over = burden(g) >= OVERLOADED;
        write(over ? "OVERLOADED" : "ENCUMBERED", px + 7, top - 6, over ? "#ff6a4a" : "#ffb347", 0.75 + 0.25 * Math.sin(g.now / 160), 7);
      }
      const recharge = (p.nextDash - g.now) / dashCooldown(g);
      const sinceReady = g.now - p.nextDash;
      if (recharge > 0 || (p.nextDash > 0 && sinceReady < 300)) {
        const bx0 = Math.round(px + 1);
        const by0 = top - 4;
        ctx.globalAlpha = recharge > 0 ? 0.9 : 1 - sinceReady / 300;
        ctx.fillStyle = "#1c1410";
        ctx.fillRect(bx0 - 1, by0 - 1, 14, 4);
        ctx.fillStyle = recharge > 0 ? "#4a7f96" : "#e8fbff";
        ctx.fillRect(bx0, by0, Math.round(12 * (1 - Math.max(0, recharge))), 2);
        ctx.globalAlpha = 1;
      }
      if (g.firebolt && !g.camp && g.now - g.nextBolt < 350) {
        const charge = Math.min(1, Math.max(0, 1 - (g.nextBolt - g.now) / BOLT_MS));
        const ready = charge >= 1;
        const since = g.now - g.nextBolt;
        const rows = Math.max(1, Math.ceil(FLAME.length * charge));
        const fx = Math.round(face < 0 ? px + 17 : px - 4);
        const fy = feet - 3;
        const hot = g.fireball;
        const cosmic = hot && g.stats.setBonus === 10;
        const pal: Record<string, string> = ready
          ? cosmic ? { a: COSMIC_FIRE.shadow, b: COSMIC_FIRE.flame, c: COSMIC_FIRE.core } : { a: hot ? "#d8301a" : "#ff6a2a", b: hot ? "#ff7a2a" : "#ffb347", c: "#fff3a0" }
          : cosmic ? { a: "#26264b", b: "#4a4b86", c: "#808bc7" } : { a: "#7a3a22", b: "#a8582a", c: "#c88a4a" };
        const sway = ready ? Math.round(Math.sin(g.now / 90)) : 0;
        if (ready && since < 250) glow(ctx, fx + 0.5, fy - 3, 14 - since / 30, cosmic ? COSMIC_FIRE.rgb : hot ? [255, 80, 40] : [255, 150, 60], 0.35);
        ctx.globalAlpha = ready ? Math.max(0, 1 - since / 350) : 0.85;
        for (let r = 0; r < rows; r++) {
          const line = FLAME[FLAME.length - 1 - r];
          const dx = r >= 4 ? sway : 0;
          for (let i = 0; i < line.length; i++) {
            const c = pal[line[i]];
            if (!c) continue;
            ctx.fillStyle = c;
            ctx.fillRect(fx - Math.floor(line.length / 2) + i + dx, fy - r, 1, 1);
          }
        }
        ctx.globalAlpha = 1;
      }
      if (g.grab) {
        const grab = g.grab;
        const cx = Math.round(px + 7);
        const cy = top - 26;
        for (let i = 0; i < 5; i++) {
          const cap = (i % 2 === 0) === (grab.next === -1) ? "A" : "D";
          const now = i === 0;
          const bob = now ? Math.round(Math.abs(Math.sin(g.now / 90)) * -2) : 0;
          const kx = cx - 27 + i * 11;
          const ky = cy + bob;
          ctx.globalAlpha = now ? 1 : 0.55 - i * 0.08;
          ctx.fillStyle = "#1c1410";
          ctx.fillRect(kx - 1, ky - 1, 11, 11);
          ctx.fillStyle = now ? "#ffe066" : "#6b5a48";
          ctx.fillRect(kx, ky, 9, 9);
          ctx.fillStyle = now ? "#b8860b" : "#4a3d30";
          ctx.fillRect(kx, ky + 7, 9, 2);
          write(cap, kx + 4.5, ky + 6.5, now ? "#1c1410" : "#d9cbb5", ctx.globalAlpha, 7);
        }
        ctx.globalAlpha = 1;
        const by = cy + 13;
        ctx.fillStyle = "#1c1410";
        ctx.fillRect(cx - 28, by - 1, 56, 6);
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(cx - 27, by, Math.round(54 * (grab.got / GRAB_NEED)), 2);
        ctx.fillStyle = "#ff5a4a";
        ctx.fillRect(cx - 27, by + 3, Math.round(54 * Math.max(0, (grab.until - g.now) / GRAB_MS)), 1);
        write("BREAK FREE!", cx, cy - 4, "#ff6a5a", 0.8 + 0.2 * Math.sin(g.now / 120), 7);
      }
      if (pose.dashing && !calm) {
        const setTier = g.stats.setBonus;
        const trail = dashColor(setTier);
        const from = (p.fromX + 0.5) * T + ox;
        const progress = Math.min(1, p.t / p.dur);
        if (setTier === WARD_SET) drawByeshkDash(ctx, from, px + 8, feet - 8, progress);
        else drawDash(ctx, from, px + 8, feet - 8, trail, setTier, 1 - progress * 0.55);
        const ghost = cached(`${key}ghost${trail}`, () => tint(parts.body, trail));
        for (const k of [0.66, 0.33]) {
          const gx = (p.fromX + (pos.x - p.fromX) * k) * T + ox;
          draw(ghost, face < 0 ? gx - 14 : gx, top, face < 0, 0.25 * k);
        }
      }
      const [sx, sy] = stretch(g);
      ctx.save();
      ctx.translate(px + 7, feet);
      ctx.scale(sx, sy);
      ctx.translate(-(px + 7), -feet);
      draw(look(parts.left, "l"), bx + pose.leftDx * face, top + pose.leftDy, face < 0, alpha);
      draw(look(parts.right, "r"), bx + pose.rightDx * face, top + pose.rightDy, face < 0, alpha);
      draw(look(pose.blink ? parts.blink : parts.body, pose.blink ? "k" : "b"), bx, top + pose.bodyDy, face < 0, alpha);
      const pick = cached(`pick${tiers.pickaxe}`, () => item("pickaxe", tiers.pickaxe));
      const pivotX = (face < 0 ? bx + 29 - HAND_X : bx + HAND_X) + 0.5;
      const pivotY = top + HAND_Y + pose.bodyDy;
      const dx = (g.aimPoint.x * T + ox - pivotX) * face;
      const dy = g.aimPoint.y * T + oy - pivotY;
      const aimAng = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, Math.atan2(dy, Math.max(0.1, dx))));
      const swing = pickSwing(g.now - p.swingAt, g.now - p.heavyAt < 320, p.cleaving);
      const carry =
        PICK_REST +
        pose.stride * 0.22 +
        pose.bodyDy * 0.06 +
        Math.sin(g.now / 520) * 0.04 +
        (pose.air ? -0.5 : 0) +
        (pose.dashing ? -0.9 : 0) +
        (hurt ? 0.3 : 0);
      const ang = aimAng + Math.PI / 4 + (swing.active ? swing.off : carry);
      const pickImg = hurt ? cached(`pick${tiers.pickaxe}hurt`, () => tint(pick, "#ff6a5a")) : pick;
      ctx.save();
      ctx.translate(Math.round(pivotX), Math.round(pivotY));
      ctx.scale(face, 1);
      if (swing.trail) {
        const trailColor = AURA[tiers.pickaxe]?.color ?? "#fff3d0";
        if (p.cleaving && !calm) drawCleave(ctx, ang + Math.atan2(HEAD_DY, HEAD_DX), trailColor, tiers.pickaxe);
        const blur = cached(`pick${tiers.pickaxe}blur`, () => tint(pick, trailColor));
        for (const [back, a] of [
          [0.28, 0.35],
          [0.56, 0.16],
        ]) {
          ctx.save();
          ctx.globalAlpha = a * alpha;
          ctx.rotate(aimAng + Math.PI / 4 + swing.off - back);
          ctx.drawImage(toCanvas(blur), -GRIP_X, -GRIP_Y);
          ctx.restore();
        }
      }
      ctx.globalAlpha = alpha;
      ctx.rotate(ang);
      ctx.drawImage(toCanvas(pickImg), -GRIP_X, -GRIP_Y);
      ctx.restore();
      ctx.restore();
      const hx = pivotX + face * (Math.cos(ang) * HEAD_DX - Math.sin(ang) * HEAD_DY);
      const hy = pivotY + Math.sin(ang) * HEAD_DX + Math.cos(ang) * HEAD_DY;
      if (!pose.flicker) {
        if (tiers.pickaxe >= 6) auras.push({ x: hx, y: hy, tier: tiers.pickaxe, seed: 9 });
        GEAR_ANCHORS.forEach(([slot, ax, ay], k) => {
          if (tiers[slot] >= 6)
            auras.push({ x: face < 0 ? bx + 29 - ax : bx + ax, y: top + ay + pose.bodyDy, tier: tiers[slot], seed: k });
        });
      }
      if (swing.spark) {
        ctx.fillStyle = Math.floor(g.now / 40) % 2 ? "#fff3a0" : "#ffffff";
        ctx.fillRect(Math.round(hx) - 3, Math.round(hy), 7, 1);
        ctx.fillRect(Math.round(hx), Math.round(hy) - 3, 1, 7);
      }
    }

    const pet = g.petActor;
    if (pet) {
      const sprite = cached(`pet${pet.key}`, () => petSprite(pet.art));
      const h = sprite.length;
      const fly = !!pet.art.fly && !g.asleep;
      const swinging = g.now < pet.hopUntil;
      const hop = swinging && !pet.art.cleave ? 3 : 0;
      const bob = fly ? Math.round(Math.sin(g.now / 160) * 2) : 0;
      const x = pet.px * T + ox;
      const y = (pet.py + 1) * T - h + oy - hop + bob;
      if (pet.art.cleave && swinging && !calm) {
        const frame = toCanvas(sprite);
        const progress = 1 - (pet.hopUntil - g.now) / SWORD_SWING_MS;
        ctx.save();
        ctx.translate(Math.round(x + frame.width / 2), Math.round(y + h / 2));
        ctx.rotate(pet.face * (-0.95 + 2.25 * progress));
        ctx.drawImage(frame, -frame.width / 2, -h / 2);
        ctx.restore();
      } else {
        draw(sprite, x, y, pet.face < 0);
      }
    }

    for (const z of g.zs)
      draw(
        cached(`z${z.big}`, () => zGlyph(z.big, "#e6e8ff")),
        z.x + ox,
        z.y + oy,
      );
    for (const q of g.parts) {
      if (q.pickup && calm) continue;
      ctx.fillStyle = q.color;
      ctx.globalAlpha = Math.min(1, q.life / (q.pickup ? 60 : 120));
      const width = q.pickup || (!calm && q.life > 210 && Math.abs(q.vx) + Math.abs(q.vy) > 2.6) ? 2 : 1;
      ctx.fillRect(Math.round(q.x + ox), Math.round(q.y + oy), width, q.pickup ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    const headX = px + 8;
    const headY = feet - 24;
    const hum = nearMotherlode(g);
    const fl = hum ? Math.round(Math.sin(g.now / 47) * 3 + Math.sin(g.now / 13) * 2) : Math.floor(g.now / 130) % 2 ? 2 : 0;
    if (!g.camp) {
      dctx.globalCompositeOperation = "source-over";
      dctx.clearRect(0, 0, VW, VH);
      dctx.fillStyle = g.depth === 7 ? "rgb(18,5,2)" : "rgb(3,2,6)";
      dctx.fillRect(0, 0, VW, VH);
      dctx.globalCompositeOperation = "destination-out";
      dctx.fillStyle = "rgba(0,0,0,0.13)";
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const i = r * g.W + c;
          if (g.seen[i] && g.map[i] === OPEN) dctx.fillRect(c * T + ox, r * T + oy, T, T);
        }
      const black = [0, 0, 0];
      glow(dctx, headX, headY, (lightRadius(g) + (g.asleep ? -0.8 : 0)) * T + fl, black, 1);
      glow(dctx, lx + 23, ly - 20, LIFT_LIGHT * T + fl, black, 1);
      for (const i of g.torches)
        glow(dctx, (i % g.W) * T + ox + 8, Math.floor(i / g.W) * T + oy + 6, torchRange(g, i) * T + fl, black, 0.95);
      for (const b of g.bolts) glow(dctx, b.x * T + ox, b.y * T + oy, (b.big ? 2.6 : 1.8) * T, black, 0.95);
      for (const f of g.fuses) glow(dctx, (f.i % g.W) * T + ox + 8, Math.floor(f.i / g.W) * T + oy + 8, 1.6 * T, black, 0.8);
      for (const s of g.spits) glow(dctx, s.x * T + ox, s.y * T + oy, 3 * T, black, 0.95);
      for (const m of g.monsters)
        if (isWyrm(m) && m.awake) {
          const mp = drawPos(m);
          glow(dctx, (mp.x + WYRM_W / 2) * T + ox, (mp.y + 1 - WYRM_H / 2) * T + oy, 3.5 * T, black, 0.7);
        }
      for (const m of g.monsters)
        if (m.wormBody) {
          for (const part of magmaWormParts(m)) {
            const pos = drawPos(part);
            const lit = exposedWormPart(g, pos);
            glow(dctx, (pos.x + 0.5) * T + ox, (pos.y + 0.5) * T + oy, T * (lit ? 1.5 : 0.6), black, lit ? 0.8 : 0.3);
          }
        }
      if (g.trader >= 0) {
        const tx = (g.trader % g.W) * T + ox + 15;
        const ty = Math.floor(g.trader / g.W) * T + oy + 12;
        glow(dctx, tx, ty, 2.6 * T + fl, black, 0.9);
      }
      const petLight = pet && PET_LIGHT[pet.key];
      if (pet && petLight) glow(dctx, pet.px * T + ox + 8, (pet.py + 0.5) * T + oy, petLight * T, black, 0.9);
      for (const m of g.monsters)
        if (m.kind === 5 || m.kind === 7 || m.kind === 10 || m.kind === ELEMENTAL_KIND) {
          const mp = drawPos(m);
          glow(dctx, (mp.x + 0.5) * T + ox, (mp.y + 0.5) * T + oy, T * 1.2, black, 0.6);
        }
      ctx.drawImage(dark, 0, 0);
      if (g.depth === 7) {
        ctx.fillStyle = `rgba(255,90,30,${0.035 + 0.015 * Math.sin(g.now / 700)})`;
        ctx.fillRect(0, 0, VW, VH);
        for (let k = 0; k < 46; k++) {
          const sx = ((k * 7919) % 997) / 997;
          const sp = 0.012 + ((k * 31) % 17) / 1000;
          const ey = VH - ((g.now * sp + ((k * 4271) % 1009) / 1009 * (VH + 40)) % (VH + 40)) + 20;
          const ex = sx * VW + Math.sin(g.now / 600 + k) * 6;
          const hot = (k + Math.floor(g.now / 140)) % 5 === 0;
          ctx.globalAlpha = 0.35 + 0.5 * Math.min(1, ey / VH);
          ctx.fillStyle = hot ? "#ffd23f" : k % 3 ? "#ff6a1a" : "#ff9a3a";
          ctx.fillRect(Math.round(ex), Math.round(ey), k % 4 ? 1 : 2, k % 4 ? 1 : 2);
        }
        ctx.globalAlpha = 1;
      }
      const sight = g.stats.oreSight;
      if (sight > 0) {
        const lit = lightRadius(g);
        const pulse = 0.35 + 0.25 * Math.sin(g.now / 300);
        for (let r = r0; r <= r1; r++)
          for (let c = c0; c <= c1; c++) {
            const o = oreOf(g.map[r * g.W + c]);
            const d = Math.hypot(c - p.x, r - (p.y - 1));
            if (o < 0 || d <= lit - 0.5 || d > lit + sight) continue;
            const fade = 1 - (d - lit) / (sight + 1);
            ctx.globalAlpha = 0.3 * fade;
            ctx.strokeStyle = g.oreColors[o];
            ctx.strokeRect(c * T + ox + 0.5, r * T + oy + 0.5, T - 1, T - 1);
            ctx.globalAlpha = pulse * fade;
            ctx.fillStyle = g.oreColors[o];
            ctx.fillRect(c * T + ox + 7, r * T + oy + 7, 2, 2);
          }
        ctx.globalAlpha = 1;
      }
      if (g.boons.has("chart")) {
        const blink = 0.55 + 0.35 * Math.sin(g.now / 260);
        ctx.fillStyle = `rgba(255,215,122,${blink})`;
        for (let r = r0; r <= r1; r++)
          for (let c = c0; c <= c1; c++) {
            const cell = g.map[r * g.W + c];
            if (!CHARTED.includes(cell)) continue;
            const X = c * T + ox;
            const Y = r * T + oy;
            for (let k = 0; k < 6; k++) {
              ctx.fillRect(X + 4 + k, Y + 4 + k, 2, 2);
              ctx.fillRect(X + 10 - k, Y + 4 + k, 2, 2);
            }
          }
        if (g.motherlode >= 0 && !g.richFound) {
          const X = (g.motherlode % g.W) * T + ox + 8;
          const Y = Math.floor(g.motherlode / g.W) * T + oy + 8;
          ctx.strokeStyle = `rgba(255,215,122,${blink})`;
          ctx.strokeRect(X - 4.5 * T, Y - 3 * T, 9 * T, 6 * T);
          write("Motherlode", X, Y - 3 * T - 3, "#ffd77a", blink, 7);
        }
      }
      for (const at of glints) {
        const lc = at % g.W;
        const lr = Math.floor(at / g.W);
        if ((lc - p.x) ** 2 + (lr - p.y) ** 2 > 100 || Math.floor((g.now + at * 97) / 220) % 7 >= 2) continue;
        const X = lc * T + ox + 7;
        const Y = lr * T + oy + 7;
        ctx.fillStyle = g.map[at] === GILDED_CHEST ? "#fff0a0" : "#fff3c8";
        ctx.fillRect(X, Y - 2, 1, 5);
        ctx.fillRect(X - 2, Y, 5, 1);
      }
    }

    ctx.globalCompositeOperation = "lighter";
    for (const i of g.torches)
      glow(ctx, (i % g.W) * T + ox + 8, Math.floor(i / g.W) * T + oy + 6, torchRange(g, i) * T, g.holyTorches.has(i) ? [90, 170, 255] : [255, 150, 60], 0.2);
    for (const t of g.traps)
      if (g.seen[t.i] && (t.key === "magma" || (t.key === "geyser" && trapCycle(g, t)?.active)))
        glow(ctx, (t.i % g.W) * T + ox + 8, Math.floor(t.i / g.W) * T + oy + 12, 1.4 * T, [255, 110, 40], 0.22);
    if (g.camp) {
      const lv = g.forgeLevel;
      const fire = hex(FORGE_LEVELS[lv - 1].look.fire[1]);
      const cx = CAMP.forge * T + ox + 1;
      const top = CAMP.ground * T + oy - FORGE_H;
      glow(ctx, cx, top + FORGE_SPOTS.mouth + 3, 36 + lv * 2, fire, flick ? 0.26 : 0.2);
      if (lv >= 7) glow(ctx, cx, CAMP.ground * T + oy, 24, [255, 90, 30], 0.18);
      if (lv >= 8) glow(ctx, cx, top + FORGE_SPOTS.chimney - 2, 16, fire, flick ? 0.3 : 0.22);
      if (lv >= 10) glow(ctx, cx, top + 3, 20 + Math.sin(g.now / 300) * 3, [215, 225, 255], 0.4);
      islandLights(ctx, glow, g.now, ox, CAMP.ground * T + oy, VW);
      const hl = Math.max(1, Math.min(HOUSE_LEVELS.length, g.houseLevel));
      const spots = HOUSE_LEVELS[hl - 1].spots;
      const hx0 = CAMP.house * T + 8 + ox - spots.door;
      const hy0 = CAMP.ground * T + oy - HOUSE_H;
      for (const [x, y, r] of spots.lights) glow(ctx, hx0 + x, hy0 + y, r, [255, 200, 110], flick ? 0.2 : 0.16);
      glow(ctx, CAMP.market * T + ox + 8, CAMP.ground * T + oy - 20, 20, [255, 200, 110], 0.1);
      glow(ctx, CAMP.smith * T + ox + 14, CAMP.ground * T + oy - 10, 14, [255, 140, 50], g.now % 1300 < 160 ? 0.28 : 0.14);
      glow(ctx, CAMP.church * T + ox + 12, CAMP.ground * T + oy - 21, 16, [255, 210, 150], flick ? 0.2 : 0.16);
      for (const [x, y] of HARBOR_LIGHTS) glow(ctx, x + ox, CAMP.ground * T + oy + y, 14, [255, 200, 110], flick ? 0.24 : 0.2);
    }
    else {
      glow(ctx, lx + 23, ly - 20, (LIFT_LIGHT - 1) * T, [255, 160, 70], flick ? 0.28 : 0.24);
      glow(ctx, lx + 23, ly - 24, 18, [255, 220, 140], 0.3);
    }
    glow(ctx, headX, headY - 4, 22, [255, 215, 130], 0.1);
    for (const b of g.bolts) glow(ctx, b.x * T + ox, b.y * T + oy, b.big ? 22 : 14, b.cosmic ? COSMIC_FIRE.rgb : b.big ? [255, 90, 40] : [255, 140, 50], b.big ? 0.6 : 0.45);
    if (pet?.art.light) glow(ctx, pet.px * T + ox + 8, (pet.py + 0.5) * T + oy, 14, hex(pet.art.light), 0.3);
    if (pet?.key === "dragon") glow(ctx, pet.px * T + ox + 9, (pet.py + 0.5) * T + oy, 12, [255, 120, 40], 0.18);
    for (const a of auras) gearAura(ctx, a.x, a.y, a.tier, fxNow, a.seed);
    if (!g.camp && g.hotOre >= 0)
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const i = r * g.W + c;
          if (g.map[i] !== ORE0 + g.hotOre || !g.seen[i] || g.map[i - g.W] !== OPEN) continue;
          auras.push({ x: c * T + ox + 8, y: r * T + oy, tier: 7, seed: i });
          glow(ctx, c * T + ox + 8, r * T + oy + 2, 10, [255, 140, 50], 0.1);
        }
    if (!g.camp && g.glowOre !== undefined && g.glowOre >= 0) {
      const pulse = 0.09 + Math.sin(g.now / 420) * 0.03;
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++)
          if (g.map[r * g.W + c] === ORE0 + g.glowOre && Math.hypot(c - p.x, r - p.y) <= 9)
            glow(ctx, c * T + ox + 8, r * T + oy + 8, 14, [194, 122, 255], pulse);
    }
    for (const ch of g.charges)
      glow(ctx, (ch.i % g.W) * T + ox + 8, Math.floor(ch.i / g.W) * T + oy + 8, 18, [191, 230, 255], Math.floor(g.now / 60) % 2 ? 0.5 : 0.25);
    const set = SETS[tiers.helm];
    if (tiers.helm >= 8 && set.gem) glow(ctx, headX, headY + 4, 20, hex(set.gem), 0.18);
    ctx.globalCompositeOperation = "source-over";

    for (const a of auras) gearSparks(ctx, a.x, a.y, a.tier, fxNow, a.seed);
    if (tiers.helm === 10 && !g.asleep) drawConstellation(ctx, headX, headY + 1, fxNow, g.stats.setBonus === 10);

    if (warded(g)) {
      const pos2 = playerPos(g);
      const cx = (pos2.x + 0.5) * T + ox;
      const cy = (pos2.y + 0.4) * T + oy;
      const since = g.now - g.wardPulse;
      const flash = since < 260 ? 1 - since / 260 : 0;
      const R = WARD_RADIUS * T;
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, cx, cy, R, [150, 80, 230], 0.08 + 0.12 * flash);
      ctx.globalCompositeOperation = "source-over";
      const n = Math.round(2 * Math.PI * R);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const wave = Math.sin(a * 6 + fxNow / 300);
        ctx.globalAlpha = (0.18 + 0.14 * wave + 0.5 * flash) * (k % 3 === 0 ? 1.4 : 1);
        ctx.fillStyle = wave > 0.7 ? "#f0d8ff" : "#c27aff";
        ctx.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.92), 1, 1);
      }
      if (flash) {
        const r2 = R * (1 - flash * 0.6);
        ctx.globalAlpha = flash * 0.6;
        ctx.fillStyle = "#e8c8ff";
        for (let k = 0; k < 48; k++) {
          const a = (k / 48) * Math.PI * 2;
          ctx.fillRect(Math.round(cx + Math.cos(a) * r2), Math.round(cy + Math.sin(a) * r2 * 0.92), 1, 1);
        }
      }
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#f0d8ff";
      for (let k = 0; k < 3; k++) {
        const a = fxNow / 900 + (k * Math.PI * 2) / 3;
        spark(ctx, cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3) * 0.92, 2);
      }
      ctx.globalAlpha = 1;
    }
    for (const fx of g.impacts) {
      const x = fx.x + ox;
      const y = fx.y + oy;
      const margin = fx.radius * 1.5 + 30;
      if (x >= -margin && y >= -margin && x <= VW + margin && y <= VH + margin) drawImpact(ctx, fx, x, y, g.now, calm);
    }
    for (const status of BLESSING_KEYS)
      if (blessed(g, status)) drawStatus(ctx, status, headX, feet, fxNow);
    if (!g.camp && !g.fainted) {
      if (g.now < p.rootUntil) drawStatus(ctx, "root", headX, feet, fxNow);
      if (g.now < p.slowUntil) drawStatus(ctx, "slow", headX, feet, fxNow);
      if (g.now < p.poisonUntil) drawStatus(ctx, "poison", headX, feet, fxNow);
      if (g.now < g.dimUntil) drawStatus(ctx, "dim", headX, feet, fxNow);
      if (g.now < p.burnUntil) drawBurn(ctx, headX, feet, 20, 24, fxNow, calm);
    }
    if (g.camp && winter) snowfall(ctx, fxNow, ox, CAMP.ground * T + oy, VW, VH, calm);
    for (const t of g.texts) write(t.text, t.x + ox, t.y + oy, t.color, Math.min(1, t.life / 300));
    flushWords();
    return { camX: Math.round(camX), camY: Math.round(camY) };
  };
}
