import type { Blessing } from "@features/deepdelve/engine/model";
import { NECROTIC_AURA_COLOR } from "@features/deepdelve/engine/monsterKinds";
import { loadEffectAtlas } from "@features/deepdelve/render/effectAtlas";
import { glow, strokeArc, TURN } from "@features/deepdelve/render/effectShapes";

type StatusAura = Blessing | "poison" | "slow" | "chill" | "root" | "dim" | "burn";

const drawStatusArt = loadEffectAtlas("status-aura-atlas", 4, 4);

const STATUS: Record<StatusAura, [index: number, width: number, height: number, rise: number, period: number]> = {
  shield: [0, 33, 35, 11, 360],
  regen: [1, 35, 38, 13, 410],
  glow: [2, 27, 24, 24, 480],
  christmas: [3, 35, 36, 11, 450],
  poison: [4, 32, 29, 8, 320],
  slow: [5, 28, 17, 3, 360],
  chill: [6, 32, 33, 11, 350],
  root: [7, 31, 22, 4, 450],
  dim: [8, 29, 22, 23, 370],
  burn: [9, 33, 33, 11, 65],
};

export function drawStatus(
  ctx: CanvasRenderingContext2D, status: StatusAura, x: number, feet: number, now: number,
  widthScale = 1, heightScale = 1,
) {
  const [index, width, height, rise, period] = STATUS[status];
  const wave = Math.sin(now / period);
  drawStatusArt(ctx, index, x, feet - rise * heightScale - wave,
    width * widthScale, (height + wave * 1.5) * heightScale, 0.74 + wave * 0.12);
}

export function drawBurn(
  ctx: CanvasRenderingContext2D, x: number, feet: number, width: number, height: number, now: number,
) {
  drawStatus(ctx, "burn", x, feet, now, Math.min(1.7, width / 20) + 0.15, Math.min(1.7, height / 22));
}

export function drawEnemyField(
  ctx: CanvasRenderingContext2D, field: "ward" | "crackedWard" | "rot",
  x: number, y: number, size: number, opacity: number,
) {
  const index = field === "ward" ? 10 : field === "crackedWard" ? 11 : 12;
  drawStatusArt(ctx, index, x, y, size, size, opacity);
}

export function drawNecroticAura(
  ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, charge: number, now: number,
) {
  const wave = (1 + Math.sin(now / 220)) / 2;
  ctx.save();
  glow(ctx, x, y, radius, [65, 224, 120], 0.26 + 0.08 * wave + 0.16 * charge);
  ctx.strokeStyle = NECROTIC_AURA_COLOR;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.48 + 0.12 * wave + 0.3 * charge;
  strokeArc(ctx, x, y, radius, radius);
  ctx.fillStyle = NECROTIC_AURA_COLOR;
  for (let k = 0; k < 8; k++) {
    const angle = k * TURN / 8 + now / 750;
    const orbit = radius * (0.65 + 0.2 * Math.sin(now / 280 + k));
    ctx.fillRect(Math.round(x + Math.cos(angle) * orbit), Math.round(y + Math.sin(angle) * orbit), 2, 2);
  }
  ctx.restore();
}
