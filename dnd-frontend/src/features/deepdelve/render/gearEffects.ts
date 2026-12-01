import { glow, spark } from "@features/deepdelve/render/effects";

export const AURA: Record<number, { rgb: number[]; color: string; alt: string }> = {
  6: { rgb: [200, 140, 255], color: "#d9b8ff", alt: "#f0a8ff" },
  7: { rgb: [255, 150, 50], color: "#ffd23f", alt: "#ff7a2a" },
  8: { rgb: [200, 230, 255], color: "#ffffff", alt: "#bfe6ff" },
  9: { rgb: [215, 15, 54], color: "#ff88a0", alt: "#bc1034" },
  10: { rgb: [133, 153, 255], color: "#f4f3ff", alt: "#a493ff" },
};

export const wave = (now: number, seed: number, period: number) =>
  ((((now + seed * 7919) % period) + period) % period) / period;

export function gearAura(ctx: CanvasRenderingContext2D, x: number, y: number, tier: number, now: number, seed: number) {
  const a = AURA[tier];
  const flick = tier === 7 ? 0.75 + 0.25 * Math.sin(now / 70 + seed) * Math.sin(now / 23 + seed) : 1;
  const pulse = tier >= 9 ? 0.75 + 0.25 * Math.sin(now / 240 + seed) : 1;
  glow(
    ctx,
    x,
    y,
    tier >= 9 ? 14 : tier === 7 ? 11 : 9,
    a.rgb,
    (tier >= 9 ? 0.21 : tier === 7 ? 0.16 : 0.08) * flick * pulse,
  );
}

export function gearSparks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tier: number,
  now: number,
  seed: number,
) {
  const a = AURA[tier];
  if (tier === 6 || tier === 7) {
    for (let k = 0; k < (tier === 7 ? 3 : 1); k++) {
      const t = wave(now, seed * 3 + k, tier === 7 ? 900 + k * 130 : 2400);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = t < 0.4 ? a.color : a.alt;
      ctx.fillRect(
        Math.round(x + Math.sin(t * 7 + k * 2 + seed) * 3),
        Math.round(y - t * (tier === 7 ? 14 : 10)),
        1,
        1,
      );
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

export interface GearAura {
  x: number;
  y: number;
  tier: number;
  seed: number;
}
