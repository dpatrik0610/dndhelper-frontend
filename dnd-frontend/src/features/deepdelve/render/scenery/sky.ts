import { hash } from "@features/deepdelve/render/scenery/layout";
import type { Ctx } from "@features/deepdelve/render/scenery/layout";

export const disc = (ctx: Ctx, cx: number, cy: number, r: number) => {
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - w, cy + dy, 2 * w + 1, 1);
  }
};

export const moonAt = (VW: number, ox: number) => ({ x: Math.round(VW * 0.76 + ox * 0.04), y: 24 });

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

export const drawClouds = (ctx: Ctx, now: number, ox: number, gy: number, VW: number) => {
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
