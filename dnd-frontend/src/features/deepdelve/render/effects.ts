import { COSMIC_FIRE, IMPACT_PALETTE, type Impact } from "@features/deepdelve/domain/impacts";
import { drawByeshkPulse } from "@features/deepdelve/render/byeshkEffects";
import { drawDashImpact } from "@features/deepdelve/render/dashEffects";
import { glow, spark, TURN } from "@features/deepdelve/render/effectShapes";
import { drawSpellImpact } from "@features/deepdelve/render/spellSprites";

export { glow, spark } from "@features/deepdelve/render/effectShapes";

export function drawImpact(
  ctx: CanvasRenderingContext2D,
  fx: Impact,
  x: number,
  y: number,
  now: number,
  calm: boolean,
) {
  const [base, light, duration, count] = IMPACT_PALETTE[fx.style];
  const t = (now - fx.at) / duration;
  if (t < 0 || t >= 1) return;
  if (fx.style === "byeshkPulse") {
    drawByeshkPulse(ctx, x, y, fx.radius, t, calm);
    return;
  }
  if (drawSpellImpact(ctx, fx.style, x, y, fx.radius, t, calm)) return;
  if (drawDashImpact(ctx, fx.style, x, y, fx.radius, t, calm)) return;
  if (fx.style === "singularity") {
    drawSingularity(ctx, x, y, fx.radius, t, calm);
    return;
  }
  const color = fx.color ?? base;
  const fade = 1 - t;
  const spread = calm ? 0.7 : 1 - fade ** 2;
  const radius = Math.max(2, fx.radius * (0.15 + 0.85 * spread));
  const rising = fx.style === "heal" || fx.style === "forge" || fx.style === "treasure";
  const floor = fx.style === "forge" || fx.style === "heal";
  const hot =
    fx.style === "fire" ||
    fx.style === "fireball" ||
    fx.style === "dragonFireball" ||
    fx.style === "bomb" ||
    fx.style === "blast" ||
    fx.style === "wyrm" ||
    fx.style === "crimson" ||
    fx.style === "stellar" ||
    fx.style === "adamantineDashHit" ||
    fx.style === "starmetalDashHit";
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = fade * 0.68;
  ctx.lineWidth = hot ? 2 : 1;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * (floor ? 0.28 : 0.84), 0, 0, TURN);
  ctx.stroke();
  if (rising || hot) {
    ctx.strokeStyle = light;
    ctx.lineWidth = 1;
    ctx.globalAlpha = fade * 0.48;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.68, radius * (floor ? 0.17 : 0.6), 0, 0, TURN);
    ctx.stroke();
  }
  if (fx.style === "treasure" || fx.style === "forge" || fx.style === "wyrm") {
    const top = y - radius * 1.25;
    const beam = ctx.createLinearGradient(x, y, x, top);
    beam.addColorStop(0, light);
    beam.addColorStop(0.32, color);
    beam.addColorStop(1, "transparent");
    ctx.globalAlpha = fade * 0.44;
    ctx.fillStyle = beam;
    ctx.fillRect(Math.round(x - radius * 0.12), top, Math.max(2, radius * 0.24), y - top);
  }
  const points = calm ? count / 2 : count;
  for (let k = 0; k < points; k++) {
    const angle = (TURN * k) / points + (rising ? spread * 0.52 : 0);
    const dist = radius * (0.78 + (k % 4) * 0.15);
    const sx = x + Math.cos(angle) * dist;
    const sy = y + Math.sin(angle) * dist * (rising ? 0.46 : 0.82) - (rising ? spread * (9 + (k % 3) * 7) : 0);
    ctx.globalAlpha = fade * (k % 3 === 0 ? 1 : 0.64);
    ctx.fillStyle = k % 3 === 0 ? light : color;
    if (k % 3 === 0) spark(ctx, sx, sy, rising ? 2 : 1);
    else ctx.fillRect(Math.round(sx), Math.round(sy), 1, hot ? 3 : 1);
  }
  ctx.restore();
}

function drawSingularity(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  t: number,
  calm: boolean,
) {
  const fade = (1 - t) ** 1.3;
  const spread = calm ? 0.8 : 1 - (1 - t) ** 4;
  const disk = radius * (0.32 + spread * 0.68);
  const core = disk * 0.29;
  ctx.save();
  glow(ctx, x, y, disk * 1.45, COSMIC_FIRE.rgb, fade * 0.64);
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let n = 0; n <= 24; n++) {
      const u = n / 24;
      const a = u * 3.8 + (arm * TURN) / 3 - (calm ? 0 : t * 5);
      const r = core + (disk - core) * u;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r * 0.57;
      if (n === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = arm === 1 ? "#9b55ff" : COSMIC_FIRE.flame;
    ctx.globalAlpha = fade * 0.46;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = COSMIC_FIRE.core;
    ctx.globalAlpha = fade * 0.75;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, core, 0, TURN);
  ctx.fillStyle = "#060311";
  ctx.globalAlpha = fade;
  ctx.fill();
  ctx.strokeStyle = "#b0a9ff";
  ctx.stroke();
  const stars = calm ? 10 : IMPACT_PALETTE.singularity[3];
  for (let k = 0; k < stars; k++) {
    const a = k * 2.4 - (calm ? 0 : t * (2 + (k % 3)));
    const r = disk * (0.5 + (k % 9) * 0.09);
    ctx.globalAlpha = fade * (0.65 + (k % 3) * 0.16);
    ctx.fillStyle = k % 3 ? COSMIC_FIRE.flame : COSMIC_FIRE.core;
    spark(ctx, Math.cos(a) * r, Math.sin(a) * r * 0.74, k % 3 ? 1 : 2);
  }
  ctx.restore();
}

export function drawCleave(ctx: CanvasRenderingContext2D, angle: number, color: string, tier: number) {
  const radius = tier >= 9 ? 21 : 18;
  ctx.save();
  ctx.lineCap = "round";
  for (const [r, width, opacity] of [
    [radius, 6, 0.28],
    [radius + 1, 2, 0.84],
    [radius - 4, 1, 0.6],
  ]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, angle - 1.15, angle + 0.12);
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = width === 1 ? "#fff0f8" : color;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFireTail(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  length: number,
  now: number,
  cosmic = false,
) {
  const speed = Math.hypot(vx, vy) || 1;
  const dx = vx / speed;
  const dy = vy / speed;
  ctx.save();
  for (let k = 8; k > 0; k--) {
    const t = k / 8;
    const drift = Math.sin(now / 110 + k * 1.8) * t * 3;
    const sx = Math.round(x - dx * length * t + dy * drift);
    const sy = Math.round(y - dy * length * t - dx * drift);
    const size = Math.max(1, Math.round((length / 4) * (1 - t)));
    ctx.fillStyle = cosmic
      ? t > 0.65
        ? COSMIC_FIRE.shadow
        : t > 0.3
          ? COSMIC_FIRE.flame
          : COSMIC_FIRE.core
      : t > 0.65
        ? "#723027"
        : t > 0.3
          ? "#db4620"
          : "#ffb853";
    ctx.globalAlpha = 1 - t * 0.76;
    ctx.fillRect(sx - (size >> 1), sy - (size >> 1), size, size);
    if (cosmic && k % 3 === 0) spark(ctx, sx + dy * 5, sy - dx * 5, 1);
  }
  ctx.restore();
}
