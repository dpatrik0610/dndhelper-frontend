import { ANVIL_PEAK, ARCH, type Ctx, hash, LIFT_X, ridge } from "@features/deepdelve/render/scenery/layout";

export const SUMMIT = 96;

export const anvilTop = (wx: number, gy: number) => {
  const d = Math.abs(wx - SUMMIT);
  const top = gy - ANVIL_PEAK + d ** 1.25 * 0.22 + ridge(wx, wx < SUMMIT ? 1 : 2) * Math.min(1, d / 20) * 1.6;
  return Math.min(gy, Math.round(top));
};

export const cliffTop = (wx: number, gy: number) => {
  if (wx > 178) return gy;
  const h = wx < 60 ? Math.min(118, 98 + (60 - wx) * 0.12) : 98 * (1 - ((wx - 60) / 118) ** 1.7);
  return Math.round(gy - h + ridge(wx, 5));
};

export const inArch = (wx: number, y: number, gy: number) => {
  const dx = Math.abs(wx - LIFT_X);
  if (dx > ARCH.half) return false;
  if (y >= gy - ARCH.rise) return true;
  const ry = ARCH.top - ARCH.rise;
  return ((gy - ARCH.rise - y) / ry) ** 2 + (dx / ARCH.half) ** 2 <= 1;
};

const GW = 256;

const GH = 200;

const LIP = 7;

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
        px(
          x,
          LIP + j,
          j === -h ? "#f5f8ff" : j < 1 ? (n < 0.13 ? "#b8cae1" : "#dfebf7") : n < 0.4 ? "#8198b4" : "#a8bcd6",
        );
      }
      continue;
    }
    px(x, LIP, "#4a6e3a");
    px(x, LIP + 1, hash(x, 20) < 0.3 ? "#3e5e32" : "#2f4a2a");
    px(x, LIP + 2, hash(x, 21) < 0.5 ? "#2f4a2a" : "#263e22");
    if (hash(x, 22) < 0.45) px(x, LIP + 3, "#263e22");
    const h = Math.floor(hash(x, 23) * 4) + (hash(x, 24) < 0.12 ? 3 : 0);
    for (let j = 1; j <= h; j++) px(x, LIP - j, j === h ? "#5a8a44" : hash(x, 25) < 0.5 ? "#3e5e32" : "#4a6e3a");
    if (h >= 4 && hash(x, 26) < 0.25)
      px(x, LIP - h - 1, ["#e8dcc0", "#d98c9a", "#ffd23f", "#9fb8ff"][Math.floor(hash(x, 27) * 4)]);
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
