import { CAMP } from "./engine";

type Ctx = CanvasRenderingContext2D;
type Glow = (ctx: Ctx, x: number, y: number, r: number, rgb: number[], a: number) => void;

const T = 16;
const LIFT_X = CAMP.lift * T + 8;
const ARCH = { half: 25, rise: 50, top: 76 };
const WARDEN = 196;
const TAVERN = 560;
const LIGHTHOUSE = 1214;
const ANVIL_PEAK = 128;

const ridge = (x: number, seed: number) =>
  Math.sin(x / 9 + seed) * 1.5 + Math.sin(x / 23 + seed * 2) * 3 + Math.sin(x / 4.3 + seed) * 0.8;

const disc = (ctx: Ctx, cx: number, cy: number, r: number) => {
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - w, cy + dy, 2 * w + 1, 1);
  }
};

const moonAt = (VW: number, ox: number) => ({ x: Math.round(VW * 0.76 + ox * 0.04), y: 24 });

const SUMMIT = 96;

const anvilTop = (wx: number, gy: number) => {
  const d = Math.abs(wx - SUMMIT);
  const top = gy - ANVIL_PEAK + d ** 1.25 * 0.22 + ridge(wx, wx < SUMMIT ? 1 : 2) * Math.min(1, d / 20) * 1.6;
  return Math.min(gy, Math.round(top));
};

const cliffTop = (wx: number, gy: number) => {
  if (wx > 178) return gy;
  const h = wx < 60 ? Math.min(118, 98 + (60 - wx) * 0.12) : 98 * (1 - ((wx - 60) / 118) ** 1.7);
  return Math.round(gy - h + ridge(wx, 5));
};

const inArch = (wx: number, y: number, gy: number) => {
  const dx = Math.abs(wx - LIFT_X);
  if (dx > ARCH.half) return false;
  if (y >= gy - ARCH.rise) return true;
  const ry = ARCH.top - ARCH.rise;
  return ((gy - ARCH.rise - y) / ry) ** 2 + (dx / ARCH.half) ** 2 <= 1;
};

const GW = 256;
const GH = 200;
const LIP = 7;

const hash = (x: number, y = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const soil = (y: number) => {
  const d = y - LIP;
  if (d < 34) return ["#3a2a20", "#35261d", "#423024"];
  if (d < 84) return ["#30231b", "#2b1f18", "#372820"];
  if (d < 130) return ["#271d17", "#221913", "#2d221b"];
  return ["#1d1612", "#19130f", "#221a15"];
};

const groundTextures: Partial<Record<"grass" | "snow", HTMLCanvasElement>> = {};

const buildGround = (snow = false) => {
  const c = document.createElement("canvas");
  c.width = GW;
  c.height = GH;
  const g = c.getContext("2d") as Ctx;
  const px = (x: number, y: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(((x % GW) + GW) % GW, y, 1, 1);
  };
  for (let y = LIP; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const tone = soil(y);
      const n = hash(x, y);
      const band = Math.sin(x / 19 + y / 5) + Math.sin(x / 7 - y / 11) * 0.5;
      px(x, y, n < 0.12 ? tone[1] : n > 0.9 ? tone[2] : band > 1.1 ? tone[1] : tone[0]);
    }
  for (let x = 0; x < GW; x++) {
    for (const [dy, d] of [
      [44, 0],
      [92, 1],
      [138, 2],
    ]) {
      const y = LIP + dy + Math.round(Math.sin(x / 23 + d) * 3 + Math.sin(x / 9 + d * 2) * 1.2);
      px(x, y, "#1c1410");
      if (hash(x, d + 9) < 0.5) px(x, y + 1, "#241a14");
    }
  }
  for (let k = 0; k < 70; k++) {
    const x = Math.floor(hash(k, 1) * GW);
    const y = LIP + 6 + Math.floor(hash(k, 2) * 26);
    px(x, y, "#5a4a3e");
    px(x + 1, y, "#4a3c32");
    if (hash(k, 3) < 0.5) px(x, y - 1, "#6e5e50");
  }
  for (let k = 0; k < 26; k++) {
    let x = Math.floor(hash(k, 4) * GW);
    const len = 6 + Math.floor(hash(k, 5) * 16);
    for (let j = 0; j < len; j++) {
      px(x, LIP + 3 + j, j < 3 ? "#2a3a22" : "#24190f");
      if (hash(k, j + 40) < 0.35) x += hash(k, j + 80) < 0.5 ? -1 : 1;
    }
  }
  const rock = (x: number, y: number, w: number, h: number, base: string, lit: string, dark: string) => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        if ((j === 0 || j === h - 1) && (i === 0 || i === w - 1)) continue;
        px(x + i, y + j, j === 0 || (i === 0 && j < h - 1) ? lit : j === h - 1 || i === w - 1 ? dark : base);
      }
  };
  for (let k = 0; k < 22; k++) {
    const w = 3 + Math.floor(hash(k, 6) * 4);
    const h = 2 + Math.floor(hash(k, 7) * 2);
    rock(Math.floor(hash(k, 8) * GW), LIP + 36 + Math.floor(hash(k, 9) * 50), w, h, "#4a4048", "#5e5460", "#2e2830");
  }
  for (let k = 0; k < 14; k++) {
    const w = 5 + Math.floor(hash(k, 10) * 6);
    const h = 3 + Math.floor(hash(k, 11) * 3);
    rock(Math.floor(hash(k, 12) * GW), LIP + 90 + Math.floor(hash(k, 13) * 95), w, h, "#3a3440", "#4a4252", "#221e28");
  }
  for (let k = 0; k < 9; k++) {
    const x = Math.floor(hash(k, 14) * GW);
    const y = LIP + 50 + Math.floor(hash(k, 15) * 130);
    const ore = ["#c8743a", "#a9b0b5", "#b08a74"][k % 3];
    px(x, y, ore);
    px(x + 1, y + 1, ore);
    px(x + 1, y, "#e8d8c8");
  }
  for (const [bx, by] of [
    [40, 150],
    [180, 118],
  ]) {
    for (let i = 0; i < 5; i++) px(bx + i, LIP + by, "#cfc6a8");
    px(bx - 1, LIP + by - 1, "#cfc6a8");
    px(bx - 1, LIP + by + 1, "#cfc6a8");
    px(bx + 5, LIP + by - 1, "#cfc6a8");
    px(bx + 5, LIP + by + 1, "#cfc6a8");
  }
  for (let x = 0; x < GW; x++) {
    if (snow) {
      const angle = (2 * Math.PI * x) / GW;
      const h = Math.round(3.2 + Math.sin(angle * 5) * 1.4 + Math.sin(angle * 11) * 0.9);
      for (let j = -h; j <= 4; j++) {
        const n = hash(x, j + 23);
        px(x, LIP + j, j === -h ? "#f5f8ff" : j < 1 ? (n < 0.13 ? "#b8cae1" : "#dfebf7") : (n < 0.4 ? "#8198b4" : "#a8bcd6"));
      }
      continue;
    }
    px(x, LIP, "#4a6e3a");
    px(x, LIP + 1, hash(x, 20) < 0.3 ? "#3e5e32" : "#2f4a2a");
    px(x, LIP + 2, hash(x, 21) < 0.5 ? "#2f4a2a" : "#263e22");
    if (hash(x, 22) < 0.45) px(x, LIP + 3, "#263e22");
    const h = Math.floor(hash(x, 23) * 4) + (hash(x, 24) < 0.12 ? 3 : 0);
    for (let j = 1; j <= h; j++) px(x, LIP - j, j === h ? "#5a8a44" : hash(x, 25) < 0.5 ? "#3e5e32" : "#4a6e3a");
    if (h >= 4 && hash(x, 26) < 0.25) px(x, LIP - h - 1, ["#e8dcc0", "#d98c9a", "#ffd23f", "#9fb8ff"][Math.floor(hash(x, 27) * 4)]);
  }
  return c;
};

export function islandGround(ctx: Ctx, now: number, ox: number, gy: number, VW: number, VH: number, snow = false) {
  const ground = snow ? "snow" : "grass";
  groundTextures[ground] ??= buildGround(snow);
  const top = gy - LIP;
  ctx.fillStyle = "#1d1612";
  ctx.fillRect(0, top + GH, VW, Math.max(0, VH - top - GH));
  for (let x = (ox % GW) - GW; x < VW; x += GW) ctx.drawImage(groundTextures[ground], x, top);
  if (snow) return;
  const first = Math.floor(-ox / 23) - 1;
  for (let k = first; k * 23 + ox < VW + 4; k++) {
    if (hash(k, 30) < 0.4) continue;
    const wx = k * 23 + Math.floor(hash(k, 31) * 12);
    const x = wx + ox;
    for (let b = 0; b < 3; b++) {
      const h = 4 + Math.floor(hash(k, 32 + b) * 4);
      const sway = Math.sin(now / 650 + wx * 0.3 + b) * 1.2;
      for (let j = 0; j < h; j++) {
        ctx.fillStyle = j > h - 2 ? "#6a9a4e" : "#3e5e32";
        ctx.fillRect(Math.round(x + b * 2 - 2 + (sway * j) / h), gy - j - 1, 1, 1);
      }
    }
  }
}

const CHRISTMAS_STAR = [
  "......g......",
  ".....gwg.....",
  ".....gwg.....",
  "gggggwwwggggg",
  ".gwwwwwwwwwg.",
  "..gwwwwwwwg..",
  "...gwwwwwg...",
  "...gwwgwwg...",
  "..gwg...gwg..",
  "..gg.....gg..",
  "..g.......g..",
];

export function christmasTree(ctx: Ctx, x: number, gy: number, VW: number) {
  if (x < -28 || x > VW + 28) return;
  ctx.fillStyle = "#795044";
  ctx.fillRect(x - 2, gy - 11, 5, 11);
  for (const [top, width] of [[43, 21], [34, 31], [24, 43]] as const) {
    for (let row = 0; row < 17; row++) {
      const half = Math.floor((row * width) / 32);
      ctx.fillStyle = row < 3 ? "#ebf5ff" : row > 13 ? "#183b33" : "#2f6d54";
      ctx.fillRect(x - half, gy - top + row, half * 2 + 1, 1);
      if (row > 4 && row < 13) {
        ctx.fillStyle = "#9bb9bb";
        ctx.fillRect(x - half, gy - top + row, 2, 1);
      }
    }
  }
  for (const [dx, dy, color] of [
    [-5, -31, "#f5c377"], [4, -26, "#df7464"], [-9, -22, "#df7464"],
    [8, -18, "#f5c377"], [-14, -12, "#d4e5ff"], [3, -12, "#f5c377"], [14, -10, "#df7464"],
  ] as const) {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, gy + dy, 2, 2);
  }
  for (const [dy, row] of CHRISTMAS_STAR.entries()) {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === ".") continue;
      ctx.fillStyle = row[dx] === "w" ? "#fff3c6" : "#e4ae52";
      ctx.fillRect(x + dx - 6, gy + dy - 54, 1, 1);
    }
  }
  for (const [dx, width, height, paper] of [[-16, 10, 7, "#b94d4c"], [7, 11, 9, "#3d769e"]] as const) {
    ctx.fillStyle = paper;
    ctx.fillRect(x + dx, gy - height - 1, width, height);
    ctx.fillStyle = "#e9c989";
    ctx.fillRect(x + dx + 4, gy - height - 1, 2, height);
    ctx.fillRect(x + dx, gy - height + 1, width, 1);
  }
}

export function snowfall(ctx: Ctx, now: number, ox: number, gy: number, VW: number, VH: number, calm: boolean) {
  if (gy < 1 || VH < 1) return;
  const time = calm ? 0 : now;
  const span = VW + 12;
  const count = Math.min(240, Math.ceil((VW * VH) / (calm ? 2400 : 1100)));
  ctx.fillStyle = "#edf6ff";
  for (let i = 0; i < count; i++) {
    const layer = hash(i, 101);
    const drift = hash(i, 102) * span + ox * (0.25 + layer * 0.6) + time * (0.004 + layer * 0.01) + 3 * Math.sin(time / 740 + i);
    const x = Math.floor(((drift % span) + span) % span) - 6;
    const y = Math.floor((hash(i, 103) * VH + time * (0.014 + layer * 0.026)) % VH);
    if (y >= gy) continue;
    const size = layer > 0.84 ? 2 : 1;
    ctx.globalAlpha = 0.42 + layer * 0.53;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
}

const CLOUDS = Array.from({ length: 6 }, (_, k) => ({
  w: 36 + Math.floor(hash(k, 50) * 50),
  y: 0.1 + hash(k, 51) * 0.42,
  at: hash(k, 52),
  speed: 0.6 + hash(k, 53) * 0.8,
  depth: 0.06 + hash(k, 54) * 0.12,
}));
const cloudTex: HTMLCanvasElement[] = [];

const buildCloud = (k: number) => {
  const { w } = CLOUDS[k];
  const h = 20;
  const n = 3 + Math.floor(w / 18);
  const blobs = Array.from({ length: n }, (_, i) => ({
    x: 6 + ((w - 12) * i) / (n - 1) + (hash(k, 60 + i) - 0.5) * 6,
    y: 12 - hash(k, 70 + i) * 5,
    r: 4 + hash(k, 80 + i) * 5 + (i > 0 && i < n - 1 ? 2 : 0),
  }));
  const inside = (x: number, y: number) =>
    y < h - 3 && y >= 0 && blobs.some((b) => (x - b.x) ** 2 + ((y - b.y) * 1.35) ** 2 <= b.r * b.r);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d") as Ctx;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      g.fillStyle = !inside(x, y - 1)
        ? "#9a96b0"
        : !inside(x, y - 2)
          ? "#7a7690"
          : !inside(x, y + 1)
            ? "#34314a"
            : y < 11
              ? "#5e5a74"
              : "#4a4660";
      g.fillRect(x, y, 1, 1);
    }
  return c;
};

export function islandSky(ctx: Ctx, now: number, ox: number, gy: number, VW: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, "#04031a");
  sky.addColorStop(0.45, "#110f38");
  sky.addColorStop(0.8, "#251d4c");
  sky.addColorStop(1, "#3a2a58");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, gy);
  const drift = Math.round(ox * 0.02);
  ctx.fillStyle = "#2a2658";
  for (let k = 0; k < 220; k++) {
    const t = hash(k, 90);
    const x = Math.round(t * (VW + 60) - 30 + (hash(k, 91) - 0.5) * 40 + drift);
    const y = Math.round(t * gy * 0.7 + (hash(k, 92) - 0.5) * 26);
    ctx.globalAlpha = 0.35 + hash(k, 93) * 0.4;
    ctx.fillRect(x, y, 1 + (k % 3 === 0 ? 1 : 0), 1);
  }
  ctx.globalAlpha = 1;
  for (let k = 0; k < 130; k++) {
    const x = Math.floor((((hash(k, 94) * (VW + 40) + drift) % (VW + 40)) + VW + 40) % (VW + 40)) - 20;
    const y = Math.floor(hash(k, 95) * gy * 0.85);
    const kind = hash(k, 96);
    const tw = Math.sin(now / (500 + hash(k, 97) * 900) + k) > 0.6;
    if (kind > 0.95) {
      ctx.fillStyle = tw ? "#ffffff" : "#d8d4f0";
      ctx.fillRect(x, y, 1, 1);
      ctx.fillStyle = "#8a86c0";
      ctx.fillRect(x - 1, y, 1, 1);
      ctx.fillRect(x + 1, y, 1, 1);
      ctx.fillRect(x, y - 1, 1, 1);
      ctx.fillRect(x, y + 1, 1, 1);
    } else {
      ctx.fillStyle = kind > 0.6 ? (tw ? "#ffffff" : "#d8d4f0") : kind > 0.25 ? "#8a86b0" : "#5a5688";
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

const drawClouds = (ctx: Ctx, now: number, ox: number, gy: number, VW: number) => {
  const span = VW + 220;
  CLOUDS.forEach((c, k) => {
    if (!cloudTex[k]) cloudTex[k] = buildCloud(k);
    const raw = c.at * span + (now / 1000) * c.speed + ox * c.depth;
    const x = Math.round((((raw % span) + span) % span) - 110);
    ctx.globalAlpha = 0.82;
    ctx.drawImage(cloudTex[k], x, Math.round(gy * c.y));
  });
  ctx.globalAlpha = 1;
};

export const LANDMARKS = [
  { x: WARDEN + 20, y: 34, name: "Reeve's Post" },
  { x: TAVERN + 29, y: 50, name: "The Bent Nail" },
  { x: LIGHTHOUSE + 1, y: 90, name: "Saltbell Light" },
  { x: 1600, y: 70, name: "The Obsidian Gale" },
];

export function islandBack(ctx: Ctx, now: number, ox: number, gy: number, VW: number) {
  const m = moonAt(VW, ox);
  ctx.fillStyle = "#efe8cf";
  disc(ctx, m.x, m.y, 8);
  ctx.fillStyle = "#cfc6a8";
  for (const [dx, dy, w] of [
    [-3, -2, 2],
    [2, 1, 3],
    [-1, 4, 2],
    [3, -4, 1],
  ])
    ctx.fillRect(m.x + dx, m.y + dy, w, w > 1 ? 2 : 1);
  drawClouds(ctx, now, ox, gy, VW);

  const hy = gy - 30;
  const sea = ctx.createLinearGradient(0, hy, 0, gy);
  sea.addColorStop(0, "#252c5a");
  sea.addColorStop(1, "#0c1030");
  ctx.fillStyle = sea;
  ctx.fillRect(0, hy, VW, gy - hy);
  ctx.fillStyle = "#3a4478";
  ctx.fillRect(0, hy, VW, 1);
  ctx.fillStyle = "#c8c8e8";
  for (let y = hy + 2; y < gy - 4; y += 3) {
    const w = 3 + ((y * 7) % 5);
    const jitter = Math.round(Math.sin(now / 420 + y * 1.3) * 3);
    ctx.globalAlpha = 0.12 + 0.12 * ((y * 5) % 3);
    ctx.fillRect(m.x - w + jitter, y, w, 1);
    ctx.fillRect(m.x + 2 - jitter, y + 1, w - 2, 1);
  }
  ctx.globalAlpha = 1;

  const far = Math.round(ox * 0.15);
  ctx.fillStyle = "#121633";
  for (let x = 0; x < VW; x++) {
    const wx = x - far;
    if (wx < 420 || wx > 640) continue;
    const h = Math.round(4 + Math.sin((wx - 420) / 70) * 3 + Math.sin(wx / 7) * 0.7);
    ctx.fillRect(x, hy - h, 1, h);
  }
  const gx = 590 + far;
  ctx.fillRect(gx, hy - 15, 5, 10);
  ctx.fillRect(gx - 1, hy - 16, 7, 2);
  ctx.fillRect(gx + 1, hy - 18, 1, 2);
  ctx.fillRect(gx + 3, hy - 18, 1, 2);
  ctx.fillRect(gx + 6, hy - 10, 6, 5);
  ctx.fillStyle = Math.floor(now / 900) % 3 ? "#ff7a4a" : "#a0402a";
  ctx.fillRect(gx + 2, hy - 13, 1, 1);

  const mid = Math.round(ox * 0.45);
  for (let x = 0; x < VW; x++) {
    const wx = x - mid;
    const top = anvilTop(wx, gy);
    if (top >= gy) continue;
    ctx.fillStyle = "#1a1530";
    ctx.fillRect(x, top, 1, gy - top);
    const lit = wx > SUMMIT;
    if (lit) {
      ctx.fillStyle = "#26203c";
      ctx.fillRect(x, top, 1, Math.min(gy - top, Math.round(26 + Math.sin(wx / 11) * 6)));
    }
    const snow = Math.round((gy - top - ANVIL_PEAK + 26) * 0.7 + Math.sin(wx / 3.1) * 2 + Math.sin(wx / 7) * 2);
    if (snow > 0) {
      ctx.fillStyle = lit ? "#c8cae6" : "#8a8cb2";
      ctx.fillRect(x, top, 1, snow);
      ctx.fillStyle = lit ? "#6a6c96" : "#4a4a72";
      ctx.fillRect(x, top + snow, 1, 1);
    }
  }

  const dune = Math.round(ox * 0.3);
  ctx.fillStyle = "#151024";
  for (let x = 0; x < VW; x += 2) {
    const h = Math.round(Math.sin((x - dune) / 31) * 2 + Math.sin((x - dune) / 9) * 1);
    ctx.fillRect(x, gy - 5 - h, 2, 7 + h);
  }
}

const house = (ctx: Ctx, x: number, gy: number, w: number, h: number, wall: string, roof: string, peak: number) => {
  ctx.fillStyle = wall;
  ctx.fillRect(x, gy - h, w, h);
  ctx.fillStyle = roof;
  for (let k = 0; k <= peak; k++) ctx.fillRect(x - 2 + k, gy - h - k, w + 4 - 2 * k, 1);
};

const windowAt = (ctx: Ctx, x: number, y: number, lit: boolean) => {
  ctx.fillStyle = lit ? "#ffcf6a" : "#3a2e3a";
  ctx.fillRect(x, y, 4, 4);
  ctx.fillStyle = "#2a1e22";
  ctx.fillRect(x + 2, y, 1, 4);
  ctx.fillRect(x, y + 2, 4, 1);
};

export function islandNear(ctx: Ctx, now: number, ox: number, gy: number, VW: number) {
  const x0 = Math.max(0, -300 + ox);
  const x1 = Math.min(VW, 180 + ox);
  for (let x = x0; x < x1; x++) {
    const wx = x - ox;
    const top = cliffTop(wx, gy);
    if (top >= gy) continue;
    for (let y = top; y < gy; y++) {
      if (inArch(wx, y, gy)) continue;
      const band = (y + Math.round(ridge(wx, 7))) % 9;
      ctx.fillStyle = y - top < 2 ? "#4a4062" : band === 0 ? "#211a2c" : (wx + y * 3) % 23 === 0 ? "#3a3050" : "#2b2238";
      ctx.fillRect(x, y, 1, 1);
    }
    if ((wx * 5) % 7 < 2) {
      ctx.fillStyle = "#2f4a2a";
      ctx.fillRect(x, top - 1, 1, 1 + ((wx * 3) % 2));
    }
  }

  const ax = LIFT_X + ox;
  ctx.fillStyle = "#050308";
  for (let y = gy - ARCH.top; y < gy; y++)
    for (let dx = -ARCH.half; dx <= ARCH.half; dx++) if (inArch(LIFT_X + dx, y, gy)) ctx.fillRect(ax + dx, y, 1, 1);
  for (let a = 0; a <= 16; a++) {
    const t = (a / 16) * Math.PI;
    const rx = ARCH.half + 2;
    const ry = ARCH.top - ARCH.rise + 2;
    const sx = Math.round(ax - Math.cos(t) * rx);
    const sy = Math.round(gy - ARCH.rise - Math.sin(t) * ry);
    ctx.fillStyle = a % 2 ? "#5a5070" : "#4a4060";
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
    ctx.fillStyle = "#1a1424";
    ctx.fillRect(sx - 2, sy + 1, 4, 1);
  }
  for (const side of [-1, 1]) {
    const px = ax + side * (ARCH.half - 1) - (side > 0 ? 3 : 0);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(px, gy - ARCH.rise, 4, ARCH.rise);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(px + (side > 0 ? 0 : 1), gy - ARCH.rise, 2, ARCH.rise);
  }
  const lamp = ax - ARCH.half + 5;
  ctx.fillStyle = "#3a2a1a";
  ctx.fillRect(lamp, gy - ARCH.rise - 1, 1, 5);
  ctx.fillStyle = Math.floor(now / 140) % 7 ? "#ffd77a" : "#ffb347";
  ctx.fillRect(lamp - 1, gy - ARCH.rise + 4, 3, 3);

  const w = WARDEN + ox;
  if (w > -60 && w < VW + 10) {
    house(ctx, w, gy, 40, 24, "#3a3448", "#2a1e2a", 8);
    ctx.fillStyle = "#16121e";
    ctx.fillRect(w + 6, gy - 13, 7, 13);
    windowAt(ctx, w + 20, gy - 16, true);
    windowAt(ctx, w + 30, gy - 16, Math.floor(now / 7000) % 4 !== 0);
    ctx.fillStyle = "#5a4a3a";
    ctx.fillRect(w + 41, gy - 46, 1, 46);
    const wave = Math.floor(now / 300) % 2;
    ctx.fillStyle = "#8a3a3a";
    ctx.fillRect(w + 42, gy - 46, 7, 2);
    ctx.fillRect(w + 42, gy - 44, 6 + wave, 2);
    ctx.fillStyle = "#e8dcc0";
    ctx.fillRect(w + 44, gy - 45, 2, 2);
    ctx.fillStyle = "#6b5a44";
    ctx.fillRect(w - 10, gy - 14, 8, 6);
    ctx.fillStyle = "#4a3a2a";
    ctx.fillRect(w - 7, gy - 8, 2, 8);
    ctx.fillStyle = "#d8d0b8";
    ctx.fillRect(w - 9, gy - 13, 2, 2);
    ctx.fillRect(w - 6, gy - 12, 3, 2);
  }

  const tv = TAVERN + ox;
  if (tv > -80 && tv < VW + 10) {
    ctx.fillStyle = "#4a3628";
    ctx.fillRect(tv, gy - 20, 58, 20);
    ctx.fillStyle = "#3e3040";
    ctx.fillRect(tv - 2, gy - 36, 62, 16);
    ctx.fillStyle = "#2a1e22";
    for (let k = 0; k < 62; k += 10) ctx.fillRect(tv - 2 + k, gy - 36, 1, 16);
    ctx.fillRect(tv - 2, gy - 21, 62, 1);
    house(ctx, tv - 2, gy - 36, 62, 0, "#3e3040", "#24182a", 12);
    ctx.fillStyle = "#2a1e22";
    ctx.fillRect(tv + 44, gy - 56, 6, 10);
    for (let k = 0; k < 3; k++) {
      const p = (now / 2600 + k / 3) % 1;
      ctx.globalAlpha = (1 - p) * 0.3;
      ctx.fillStyle = "#968c96";
      ctx.fillRect(Math.round(tv + 46 + Math.sin(p * 5 + k) * 2 + p * 6), Math.round(gy - 58 - p * 20), 2, 2);
    }
    ctx.globalAlpha = 1;
    for (const [dx, dy] of [
      [6, -15],
      [18, -15],
      [40, -15],
      [6, -31],
      [26, -31],
      [46, -31],
    ])
      windowAt(ctx, tv + dx, gy + dy, (dx + dy + Math.floor(now / 9000)) % 5 !== 0);
    ctx.fillStyle = "#16121e";
    ctx.fillRect(tv + 28, gy - 12, 7, 12);
    ctx.fillStyle = "#5a4a3a";
    ctx.fillRect(tv + 58, gy - 26, 8, 1);
    ctx.fillStyle = "#6b4423";
    const swing = Math.round(Math.sin(now / 700));
    ctx.fillRect(tv + 61 + swing, gy - 25, 7, 6);
    ctx.fillStyle = "#c8a050";
    ctx.fillRect(tv + 63 + swing, gy - 23, 3, 2);
  }

  const lh = LIGHTHOUSE + ox;
  if (lh > -40 && lh < VW + 40) {
    ctx.fillStyle = "#241c2e";
    ctx.fillRect(lh - 12, gy - 6, 26, 6);
    ctx.fillRect(lh - 8, gy - 9, 18, 3);
    for (let y = 0; y < 64; y++) {
      const half = Math.round(7 - y / 16);
      const stripe = Math.floor(y / 10) % 2;
      ctx.fillStyle = stripe ? "#6a2e34" : "#8a8494";
      ctx.fillRect(lh - half + 1, gy - 9 - y, half * 2, 1);
      ctx.fillStyle = "#1a1424";
      ctx.fillRect(lh + half, gy - 9 - y, 1, 1);
    }
    ctx.fillStyle = "#2a2234";
    ctx.fillRect(lh - 6, gy - 75, 14, 2);
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(lh - 3, gy - 82, 8, 7);
    ctx.fillStyle = "#2a2234";
    ctx.fillRect(lh - 3, gy - 82, 1, 7);
    ctx.fillRect(lh + 4, gy - 82, 1, 7);
    for (let k = 0; k < 5; k++) ctx.fillRect(lh - 4 + k, gy - 83 - k, 10 - 2 * k, 1);
  }
}

export function islandLights(ctx: Ctx, glow: Glow, now: number, ox: number, gy: number, VW: number) {
  const m = moonAt(VW, ox);
  glow(ctx, m.x, m.y, 30, [200, 200, 255], 0.16);
  glow(ctx, LIFT_X + ox - ARCH.half + 5, gy - ARCH.rise + 5, 14, [255, 190, 90], 0.3);
  for (const [x, y] of [
    [WARDEN + 22, -14],
    [TAVERN + 20, -13],
    [TAVERN + 26, -29],
  ])
    glow(ctx, x + ox, gy + y, 12, [255, 190, 100], 0.12);
  const lx = LIGHTHOUSE + ox + 1;
  const ly = gy - 79;
  glow(ctx, lx, ly, 18, [255, 240, 180], 0.35);
  const a = Math.cos(now / 1600);
  const reach = 150 * a;
  const g = ctx.createLinearGradient(lx, ly, lx + reach, ly);
  g.addColorStop(0, "rgba(255,240,180,0.22)");
  g.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(lx + reach, ly - 14 * Math.abs(a));
  ctx.lineTo(lx + reach, ly + 14 * Math.abs(a));
  ctx.closePath();
  ctx.fill();
}

const SHORE = LIGHTHOUSE + 20;
const DOCK = { from: SHORE + 12, to: CAMP.W * T + 8 };
const SHIP = { from: 1372, to: 1752 };
const WATER = 6;
const GANGWAY = { foot: CAMP.ship * T + 22, top: CAMP.ship * T + 62 };

const bedAt = (wx: number, gy: number) => {
  const d = Math.max(0, wx - SHORE);
  return gy + Math.min(118, Math.round((d * d) / 170 + d * 0.06));
};

const line = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number) => {
  const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let k = 0; k <= n; k++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), 1, 1);
};

const deckAt = (u: number, gy: number) => (u < 0.16 ? gy - 60 : u > 0.86 ? gy - 48 : gy - 38);

const keelAt = (u: number, gy: number) =>
  gy + 30 - Math.round(36 * (u < 0.5 ? ((0.5 - u) / 0.5) ** 5 : ((u - 0.5) / 0.5) ** 2.4));

const MASTS = [
  { u: 0.27, h: 115, sails: [64, 52, 38] },
  { u: 0.52, h: 132, sails: [76, 62, 46] },
  { u: 0.77, h: 105, sails: [60, 48, 34] },
];

const sail = (ctx: Ctx, cx: number, top: number, w: number, h: number, now: number, k: number, stripe: boolean) => {
  for (let j = 0; j < h; j++) {
    const belly = Math.round(Math.sin((j / h) * Math.PI) * (3 + Math.sin(now / 900 + k) * 0.8));
    const half = Math.round(w / 2 - (j / h) * 2);
    ctx.fillStyle = stripe && Math.abs(j - h / 2) < 3 ? "#7a1f22" : j % 7 === 0 ? "#a89c80" : "#cfc3a4";
    ctx.fillRect(cx - half + belly, top + j, half * 2, 1);
    ctx.fillStyle = "#8a7e66";
    ctx.fillRect(cx + half + belly - 2, top + j, 2, 1);
  }
  ctx.fillStyle = "#3a2618";
  ctx.fillRect(cx - Math.round(w / 2) - 3, top - 2, w + 6, 2);
};

const ship = (ctx: Ctx, now: number, ox: number, gy: number) => {
  const L = SHIP.to - SHIP.from;
  const bob = Math.round(Math.sin(now / 1400));
  const sx = (u: number) => SHIP.from + ox + Math.round(u * L);
  const mastTop = (m: (typeof MASTS)[number]) => gy - 38 - m.h + bob;

  ctx.fillStyle = "#2a1e16";
  for (const m of MASTS) {
    line(ctx, sx(m.u), mastTop(m) + 4, sx(0) + 4, deckAt(0, gy) + bob);
    line(ctx, sx(m.u), mastTop(m) + 4, sx(1) + 46, gy - 66 + bob);
  }
  line(ctx, sx(MASTS[0].u), mastTop(MASTS[0]), sx(MASTS[1].u), mastTop(MASTS[1]) + 30);
  line(ctx, sx(MASTS[1].u), mastTop(MASTS[1]), sx(MASTS[2].u), mastTop(MASTS[2]) + 30);

  const fore = MASTS[2];
  const jibTop = mastTop(fore) + 20;
  const jibBot = gy - 66 + bob;
  for (let y = jibTop; y < jibBot; y++) {
    const t = (y - jibTop) / (jibBot - jibTop);
    const xa = sx(fore.u) + 6 + Math.round(t * 30);
    const xb = sx(fore.u) + 6 + Math.round(t * (sx(1) + 40 - sx(fore.u)));
    ctx.fillStyle = (y - jibTop) % 9 === 0 ? "#a89c80" : "#cfc3a4";
    ctx.fillRect(xa, y, Math.max(1, xb - xa), 1);
  }

  for (let wx = SHIP.from; wx <= SHIP.to; wx++) {
    const u = (wx - SHIP.from) / L;
    const top = deckAt(u, gy) + bob;
    const keel = keelAt(u, gy) + bob;
    const x = wx + ox;
    for (let y = top; y < keel; y++) {
      const r = y - top;
      ctx.fillStyle =
        r < 2
          ? "#0e0c12"
          : r === 5 || r === 6
            ? "#c9a04a"
            : y >= gy + WATER - 2 + bob
              ? (wx + y) % 9 === 0
                ? "#243a38"
                : "#2c4440"
              : Math.floor(r / 4) % 2
                ? "#1c1a22"
                : "#25222c";
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = "#2a2230";
    if (wx % 6 === 0) ctx.fillRect(x, top - 4, 1, 4);
    ctx.fillRect(x, top - 5, 1, 1);
  }
  for (let wx = SHIP.from + 70; wx < SHIP.to - 60; wx += 26) {
    const x = wx + ox;
    const y = gy - 26 + bob;
    ctx.fillStyle = "#7a1f22";
    ctx.fillRect(x - 1, y - 2, 8, 2);
    ctx.fillStyle = "#0a080c";
    ctx.fillRect(x, y, 6, 5);
    ctx.fillStyle = "#3a3a48";
    ctx.fillRect(x + 2, y + 2, 3, 2);
  }
  for (let k = 0; k < 3; k++) {
    const x = sx(0) + 10 + k * 14;
    ctx.fillStyle = "#0a080c";
    ctx.fillRect(x - 1, gy - 51 + bob, 8, 8);
    ctx.fillStyle = Math.floor(now / 5000 + k) % 5 ? "#ffcf6a" : "#c88a3a";
    ctx.fillRect(x, gy - 50 + bob, 6, 6);
    ctx.fillStyle = "#0a080c";
    ctx.fillRect(x + 3, gy - 50 + bob, 1, 6);
  }
  ctx.fillStyle = "#3a2618";
  ctx.fillRect(sx(0) - 2, gy - 70 + bob, 2, 12);
  ctx.fillStyle = "#ffd77a";
  ctx.fillRect(sx(0) - 4, gy - 72 + bob, 5, 5);

  ctx.fillStyle = "#3a2618";
  line(ctx, sx(1) - 4, gy - 46 + bob, sx(1) + 46, gy - 66 + bob);
  line(ctx, sx(1) - 4, gy - 45 + bob, sx(1) + 46, gy - 65 + bob);
  const fx = sx(1);
  ctx.fillStyle = "#1c1a22";
  ctx.fillRect(fx - 2, gy - 52 + bob, 8, 6);
  ctx.fillRect(fx + 4, gy - 50 + bob, 6, 3);
  ctx.fillStyle = "#c9a04a";
  ctx.fillRect(fx + 1, gy - 56 + bob, 2, 4);
  ctx.fillStyle = "#ff5a3a";
  ctx.fillRect(fx + 4, gy - 51 + bob, 1, 1);

  MASTS.forEach((m, k) => {
    const x = sx(m.u);
    const top = mastTop(m);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(x - 1, top, 4, m.h);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(x - 1, top, 1, m.h);
    let y = gy - 50 + bob;
    m.sails.forEach((w, j) => {
      const h = Math.round(w * 0.42);
      y -= h + 4;
      sail(ctx, x + 1, y, w, h, now, k * 3 + j, k === 1 && j === 1);
    });
    if (k !== 1) return;
    ctx.fillStyle = "#3a2618";
    ctx.fillRect(x - 6, top + 18, 14, 4);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(x - 5, top + 14, 1, 4);
    ctx.fillRect(x + 6, top + 14, 1, 4);
    const wave = Math.floor(now / 260) % 3;
    ctx.fillStyle = "#0c0a10";
    ctx.fillRect(x + 3, top - 1, 16 + (wave === 1 ? 1 : 0), 10);
    ctx.fillRect(x + 19, top + (wave === 2 ? 1 : 0), 2, 8);
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(x + 8, top + 2, 6, 3);
    ctx.fillRect(x + 7, top + 3, 1, 1);
    ctx.fillRect(x + 14, top + 1, 2, 1);
    ctx.fillRect(x + 9, top + 6, 4, 1);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(x + 9, top + 3, 1, 1);
  });
};

export function harbor(ctx: Ctx, now: number, ox: number, gy: number, VW: number, VH: number) {
  const x0 = Math.max(0, SHORE + ox);
  if (x0 >= VW) return;
  const surf = gy + WATER;
  const far = ctx.createLinearGradient(0, gy - 30, 0, surf);
  far.addColorStop(0, "#252c5a");
  far.addColorStop(1, "#0c1030");
  const deep = ctx.createLinearGradient(0, surf, 0, gy + 120);
  deep.addColorStop(0, "#1a2a5a");
  deep.addColorStop(1, "#070c20");
  for (let x = x0; x < VW; x++) {
    const wx = x - ox;
    const bed = bedAt(wx, gy);
    const dry = bed <= surf;
    ctx.fillStyle = far;
    ctx.fillRect(x, gy - 9, 1, Math.min(bed, surf) - (gy - 9));
    if (!dry) {
      ctx.fillStyle = deep;
      ctx.fillRect(x, surf, 1, bed - surf);
    }
    const n = hash(wx, 7);
    ctx.fillStyle = dry ? (n < 0.3 ? "#b09a72" : "#9a8462") : n < 0.2 ? "#5a5070" : "#4a4460";
    ctx.fillRect(x, bed, 1, 4);
    ctx.fillStyle = dry ? "#6a5a44" : "#2e2a3c";
    ctx.fillRect(x, bed + 4, 1, 13);
    ctx.fillStyle = "#1d1612";
    ctx.fillRect(x, bed + 17, 1, Math.max(0, VH - bed - 17));
    if (hash(wx, 8) < 0.06) {
      ctx.fillStyle = dry ? "#c8b8a0" : "#5a4a6a";
      ctx.fillRect(x, bed + 1, 2, 1);
    }
  }

  if (SHIP.from + ox < VW && SHIP.to + 60 + ox > 0) ship(ctx, now, ox, gy);

  for (let x = x0; x < VW; x++) {
    const wx = x - ox;
    const bed = bedAt(wx, gy);
    if (bed <= surf) continue;
    ctx.fillStyle = "rgba(16, 32, 78, 0.5)";
    ctx.fillRect(x, surf + 1, 1, bed - surf - 1);
    ctx.fillStyle = hash(Math.floor(wx / 3), Math.floor(now / 700)) < 0.1 || bed - surf < 4 ? "#c8d0f0" : "#4a5a9a";
    ctx.fillRect(x, surf + Math.round(Math.sin(wx / 9 + now / 600)), 1, 1);
  }

  ctx.fillStyle = "#6b4423";
  line(ctx, GANGWAY.foot + ox, gy - 1, GANGWAY.top + ox, gy - 38);
  line(ctx, GANGWAY.foot + ox + 1, gy - 1, GANGWAY.top + ox + 1, gy - 38);
  ctx.fillStyle = "#3a2618";
  line(ctx, GANGWAY.foot + ox, gy - 8, GANGWAY.top + ox, gy - 45);
  for (let k = 1; k < 6; k++) {
    const t = k / 6;
    ctx.fillRect(Math.round(GANGWAY.foot + ox + t * (GANGWAY.top - GANGWAY.foot)), Math.round(gy - 8 - t * 37), 1, 7);
  }

  const d1 = Math.min(VW, DOCK.to + ox);
  if (d1 <= 0) return;
  for (let wx = DOCK.from; wx <= DOCK.to; wx += 40) {
    const x = wx + ox;
    if (x < -6 || x > VW) continue;
    const bed = bedAt(wx, gy);
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(x, gy + 2, 4, bed - gy);
    ctx.fillStyle = "#2a1e14";
    ctx.fillRect(x + 3, gy + 2, 1, bed - gy);
    ctx.fillStyle = "#2f4a2a";
    ctx.fillRect(x, surf - 1, 4, 3);
  }
  for (let x = Math.max(0, DOCK.from + ox); x < d1; x++) {
    const wx = x - ox;
    ctx.fillStyle = "#8a6a44";
    ctx.fillRect(x, gy, 1, 1);
    ctx.fillStyle = wx % 9 === 0 ? "#2a1e14" : "#5a3e26";
    ctx.fillRect(x, gy + 1, 1, 3);
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(x, gy + 4, 1, 1);
  }
  for (const wx of [DOCK.from + 2, CAMP.ship * T - 60, CAMP.ship * T + 120, CAMP.ship * T + 240]) {
    const x = wx + ox;
    ctx.fillStyle = "#2a2230";
    ctx.fillRect(x, gy - 4, 5, 4);
    ctx.fillStyle = "#4a4458";
    ctx.fillRect(x, gy - 5, 5, 1);
  }
  const cx = CAMP.ship * T + ox;
  for (const [bx, by, w] of [
    [cx - 28, gy - 10, 10],
    [cx - 24, gy - 19, 9],
  ]) {
    ctx.fillStyle = "#5a3e26";
    ctx.fillRect(bx, by, w, w);
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(bx, by, w, 1);
    ctx.fillRect(bx, by, 1, w);
    ctx.fillRect(bx + w - 1, by, 1, w);
    line(ctx, bx, by + w - 1, bx + w - 1, by);
  }
  ctx.fillStyle = "#4a3020";
  ctx.fillRect(cx - 40, gy - 9, 8, 9);
  ctx.fillStyle = "#2a1e14";
  ctx.fillRect(cx - 40, gy - 7, 8, 1);
  ctx.fillRect(cx - 40, gy - 3, 8, 1);
  const lp = DOCK.from + 18 + ox;
  ctx.fillStyle = "#3a2a1c";
  ctx.fillRect(lp, gy - 30, 2, 30);
  ctx.fillRect(lp, gy - 30, 6, 1);
  ctx.fillStyle = Math.floor(now / 160) % 9 ? "#ffd77a" : "#ffb347";
  ctx.fillRect(lp + 4, gy - 28, 3, 4);
}

export const HARBOR_LIGHTS = [
  [DOCK.from + 23, -26],
  [SHIP.from - 2, -70 + 2],
  [SHIP.from + 24, -47],
] as const;
