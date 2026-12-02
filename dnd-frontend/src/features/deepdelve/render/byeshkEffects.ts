import { IMPACT_PALETTE } from "@features/deepdelve/domain/impacts";
import { glow, spark, TURN } from "@features/deepdelve/render/effectShapes";

const [VIOLET, PEARL] = IMPACT_PALETTE.byeshkPulse;

function mist(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  opacity: number,
  angle = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, height / width);
  glow(ctx, 0, 0, width, [146, 54, 242], opacity);
  ctx.restore();
}

function prism(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tilt: number, glint: number) {
  const width = size * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = "#7945bd";
  ctx.beginPath();
  ctx.moveTo(-width * 0.3, -size * 0.78);
  ctx.lineTo(width, -size * 0.16);
  ctx.lineTo(width * 0.87, size * 0.44);
  ctx.lineTo(-width * 0.4, size * 0.62);
  ctx.lineTo(-width, size * 0.08);
  ctx.lineTo(-width * 0.85, -size * 0.39);
  ctx.fill();
  ctx.fillStyle = glint > 0.65 ? PEARL : "#d59bfb";
  ctx.beginPath();
  ctx.moveTo(-width * 0.3, -size * 0.78);
  ctx.lineTo(width, -size * 0.16);
  ctx.lineTo(width * 0.16, -size * 0.01);
  ctx.lineTo(-width * 0.85, -size * 0.39);
  ctx.fill();
  ctx.fillStyle = glint > 0.5 ? VIOLET : "#995cda";
  ctx.beginPath();
  ctx.moveTo(-width * 0.85, -size * 0.39);
  ctx.lineTo(width * 0.16, -size * 0.01);
  ctx.lineTo(-width * 0.4, size * 0.62);
  ctx.lineTo(-width, size * 0.08);
  ctx.fill();
  ctx.restore();
}

export function drawByeshkWard(ctx: CanvasRenderingContext2D, time: number, pressure: number) {
  const drift = Math.sin(time * 1.3);
  ctx.save();
  mist(ctx, -15 + drift * 3, 10.5, 16, 5.5, 0.28 + pressure * 0.26, -0.22);
  mist(ctx, 14 - drift * 2, 12, 14, 4.5, 0.23 + pressure * 0.21, 0.1);
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? -1 : 1;
    const phase = (time * (0.31 + (i % 3) * 0.038) + i * 0.278 + 0.13) % 1;
    const bloom = Math.sin(phase * Math.PI);
    const glint = 0.5 + 0.5 * Math.sin(i * 2.2 + time * 3.9);
    const x = side * (13 + (i % 4) * 3.2 + phase * 7 - pressure * 4) + Math.sin(time * 1.9 + i) * 2;
    const y = 12 - phase * (16 + (i % 3) * 5);
    const size = (i % 3 === 0 ? 6.7 : 3.9) * (0.7 + bloom * 0.4 + pressure * 0.2);
    ctx.globalAlpha = alpha * bloom * (0.68 + glint * 0.19 + pressure * 0.12);
    prism(ctx, x, y, size, side * (0.26 + phase * 0.7) + Math.sin(time * 2.6 + i) * 0.38, glint);
    ctx.fillStyle = glint > 0.52 ? PEARL : VIOLET;
    ctx.fillRect(x + side * (2 + phase * 3), y + 3 + phase * 4, 0.9, 0.9);
  }
  ctx.restore();
}

export function drawByeshkPulse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  range: number,
  age: number,
  calm: boolean,
) {
  const fade = ctx.globalAlpha * (1 - age) ** 1.2;
  const spread = calm ? 0.75 : 1 - 0.56 * (1 - age) ** 2.4;
  const radius = range * spread;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fade;
  mist(ctx, -radius * 0.66, 6, radius * 0.67, 8, calm ? 0.23 : 0.46, -0.12);
  mist(ctx, radius * 0.66, 7, radius * 0.67, 7, calm ? 0.23 : 0.46, 0.15);
  const count = calm ? 5 : 12;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TURN + Math.sin(i * 7.3) * 0.18;
    const distance = radius * (0.73 + (i % 4) * 0.09);
    const px = Math.cos(angle) * distance;
    const py = Math.sin(angle) * distance;
    const size = (i % 3 === 0 ? 7 : 4.5) * (calm ? 0.64 : 1 - age * 0.54);
    const glint = i % 3 === 0 ? 0.88 : 0.4;
    ctx.globalAlpha = fade * (calm ? 0.42 : 0.66 + (i % 3) * 0.13);
    prism(ctx, px, py, size, angle + Math.PI / 2, glint);
    if (!calm) {
      ctx.fillStyle = i % 2 ? VIOLET : PEARL;
      ctx.fillRect(px * 0.69, py * 0.69 + (i % 2 ? 2 : -1), 1.1, 1.1);
    }
  }
  ctx.restore();
}

export function drawByeshkRune(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, t: number) {
  const [violet, light, , count] = IMPACT_PALETTE.byeshkDash;
  const r = radius * (0.55 + 0.65 * (1 - (1 - t) ** 2));
  ctx.save();
  ctx.globalAlpha = (1 - t) ** 1.5;
  glow(ctx, x, y, r + 4, [132, 52, 255], 0.42);
  ctx.strokeStyle = violet;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.42, 0, 0, TURN);
  ctx.moveTo(x + r * 0.7, y);
  ctx.ellipse(x, y, r * 0.7, r * 0.29, 0, 0, TURN);
  ctx.stroke();
  ctx.strokeStyle = light;
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * TURN + t * 1.4;
    const gx = Math.round(x + Math.cos(angle) * r);
    const gy = Math.round(y + Math.sin(angle) * r * 0.42);
    ctx.beginPath();
    ctx.moveTo(gx, gy - 2);
    ctx.lineTo(gx + 1.5, gy);
    ctx.lineTo(gx, gy + 2);
    ctx.lineTo(gx - 1.5, gy);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawByeshkDash(ctx: CanvasRenderingContext2D, from: number, to: number, y: number, progress: number) {
  const span = to - from;
  if (Math.abs(span) < 1) return;
  const [violet, light] = IMPACT_PALETTE.byeshkDash;
  const fade = 1 - progress * 0.5;
  const ribbon = ctx.createLinearGradient(from, y, to, y);
  ribbon.addColorStop(0, "#7938d8");
  ribbon.addColorStop(0.55, violet);
  ribbon.addColorStop(1, light);

  ctx.save();
  ctx.lineCap = "round";
  glow(ctx, to, y, 15, [161, 67, 255], 0.55 * fade);
  for (const side of [-1, 1]) {
    const curl = side * (8 + 5 * progress);
    ctx.beginPath();
    ctx.moveTo(from, y);
    ctx.bezierCurveTo(from + span * 0.3, y + curl, to - span * 0.25, y - curl * 1.7, to, y);
    ctx.strokeStyle = "#8e37f5";
    ctx.lineWidth = 6;
    ctx.globalAlpha = fade * 0.42;
    ctx.stroke();
    ctx.strokeStyle = ribbon;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = fade;
    ctx.stroke();
  }

  ctx.globalAlpha = fade * 0.9;
  const step = Math.sign(span) * 4;
  const sparks = Math.min(12, Math.floor(Math.abs(span) / 4));
  for (let k = 1; k <= sparks; k++) {
    const x = to - k * step;
    const offset = (k % 2 ? -1 : 1) * (4 + ((k * 7) % 8) * progress);
    ctx.fillStyle = k % 3 === 0 ? light : violet;
    spark(ctx, x, y + offset, k % 3 === 0 ? 2 : 1);
  }
  ctx.restore();
}
