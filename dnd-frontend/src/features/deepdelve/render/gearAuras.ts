import type { AuraTier } from "@features/deepdelve/domain/gear";
import { IMPACT_PALETTE } from "@features/deepdelve/domain/impacts";
import { T } from "@features/deepdelve/engine/tiles";
import { drawByeshkWard } from "@features/deepdelve/render/byeshkEffects";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import { drawFlame, strokeArc, TURN } from "@features/deepdelve/render/effectShapes";

export function drawGearAura(
  ctx: CanvasRenderingContext2D,
  tier: Exclude<AuraTier, 10>,
  x: number,
  feet: number,
  frame: RenderFrame,
) {
  const { g, p, fxNow, calm } = frame;
  const time = fxNow / 1000;
  ctx.save();
  ctx.translate(x, feet - T);
  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  switch (tier) {
    case 6: {
      const pulse = !calm && g.impacts.find((fx) => fx.style === "byeshkPulse");
      const pressure = pulse ? Math.max(0, 1 - (g.now - pulse.at) / IMPACT_PALETTE.byeshkPulse[2]) ** 2 : 0;
      drawByeshkWard(ctx, time, pressure);
      break;
    }
    case 7:
      drawCinderite(ctx, time);
      break;
    case 8:
      drawMithral(ctx, time);
      break;
    case 9: {
      const hit = p.lastHurt > 0 ? Math.max(0, 1 - (g.now - p.lastHurt) / 340) : 0;
      drawAdamantine(ctx, time, calm ? hit * 0.4 : hit, calm);
      break;
    }
  }
  ctx.restore();
}

function drawCinderite(ctx: CanvasRenderingContext2D, time: number) {
  ctx.strokeStyle = "#fd7d31ac";
  const spin = time * 1.4;
  strokeArc(ctx, 0, 13, 17, 4, 0, spin, spin + 2.4);
  strokeArc(ctx, 0, 13, 17, 4, 0, spin + Math.PI, spin + Math.PI + 1.8);
  for (let i = 0; i < 9; i++) {
    const age = (time * (0.78 + (i % 3) * 0.11) + i * 0.37) % 1;
    const angle = (i / 9) * TURN + time * 0.7;
    const x = Math.cos(angle) * (15 + 5 * age);
    const y = 13 + 4 * Math.sin(angle) - age * (23 + (i % 3) * 4);
    ctx.globalAlpha = Math.sin(age * Math.PI) * 0.86;
    if (i % 3 === 0) drawFlame(ctx, x, y, 2.6 - age, 11 - age * 4, 4 * Math.sin(angle + age * 4));
    else {
      ctx.fillStyle = i % 2 ? "#ffc366" : "#ff7432";
      ctx.fillRect(Math.round(x), Math.round(y), 1.5, 2.5 - age);
    }
  }
}

function drawMithral(ctx: CanvasRenderingContext2D, time: number) {
  const orbit = time * 1.2;
  const tilt = -0.25;
  ctx.strokeStyle = "#8fcfff67";
  strokeArc(ctx, 0, 0, 23, 12, tilt, orbit + 0.2, orbit + 2.8);
  strokeArc(ctx, 0, 0, 23, 12, tilt, orbit + 3.34, orbit + 5.94);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * TURN + orbit;
    const x = Math.cos(angle) * 23;
    const y = Math.sin(angle) * 12;
    const gx = x * Math.cos(tilt) - y * Math.sin(tilt);
    const gy = y * Math.cos(tilt) + x * Math.sin(tilt);
    const pulse = (0.5 + 0.5 * Math.cos(time * 3 - i * 0.95)) ** 2;
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.strokeStyle = pulse > 0.55 ? "#f5fcff" : "#a8deff";
    ctx.beginPath();
    ctx.moveTo(gx, gy - 3.5);
    ctx.lineTo(gx, gy + 3.5);
    ctx.moveTo(gx - 3, gy + (i % 2 ? 1.5 : -1.5));
    ctx.lineTo(gx, gy - 1.5);
    ctx.lineTo(gx + 3, gy + (i % 3 ? 1.5 : -1.5));
    ctx.stroke();
  }
}

function drawAdamantine(ctx: CanvasRenderingContext2D, time: number, hit: number, calm: boolean) {
  const radius = 20 + (calm ? 0 : hit * 3);
  const panels = 6;
  for (let i = 0; i < panels; i++) {
    const angle = (i / panels) * TURN;
    const active = (0.5 + 0.5 * Math.cos(time * 2.6 - angle)) ** 4;
    const width = 8.6;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(radius - 3, -width);
    ctx.lineTo(radius + 1, -width * 0.62);
    ctx.lineTo(radius + 1, width * 0.62);
    ctx.lineTo(radius - 3, width);
    ctx.lineTo(radius - 6, 0);
    ctx.closePath();
    ctx.fillStyle = "#7a1836";
    ctx.globalAlpha = 0.26 + 0.36 * active + 0.3 * hit;
    ctx.fill();
    ctx.globalAlpha = 0.28 + 0.4 * active + 0.32 * hit;
    ctx.strokeStyle = "#ff768a";
    ctx.stroke();
    ctx.globalAlpha = Math.min(1, active * 0.78 + hit);
    ctx.strokeStyle = "#ffd1b2";
    ctx.beginPath();
    ctx.moveTo(radius - 3, -width);
    ctx.lineTo(radius + 1, -width * 0.62);
    ctx.lineTo(radius + 1, width * 0.62);
    ctx.stroke();
    ctx.restore();
  }
}
