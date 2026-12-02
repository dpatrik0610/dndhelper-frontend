import { SETS } from "@features/deepdelve/domain/gear";
import { IMPACT_PALETTE, type ImpactStyle } from "@features/deepdelve/domain/impacts";
import { dashCooldown } from "@features/deepdelve/engine/combat";
import { WARD_SET } from "@features/deepdelve/engine/playerEffects";
import { DASH_MS } from "@features/deepdelve/engine/playerMotion";
import { isOpen, T } from "@features/deepdelve/engine/tiles";
import { drawByeshkDash, drawByeshkRune } from "@features/deepdelve/render/byeshkEffects";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import { drawFlame, strokeArc, TURN } from "@features/deepdelve/render/effectShapes";
import { drawStarmetalBurst, drawStarmetalWarp } from "@features/deepdelve/render/starmetalEffects";

const WAKE_MS = 260;
const FIRE_WAKE_MS = 440;
const WARP_WAKE_MS = 420;

export function drawDashTrail(ctx: CanvasRenderingContext2D, frame: RenderFrame) {
  const { g, p, ox, oy, calm } = frame;
  const trail = p.dashTrail;
  if (calm || !trail) return;
  const elapsed = g.now - (p.dashUntil - DASH_MS);
  const duration =
    trail.tier === WARD_SET ? 0 : trail.tier === 7 ? FIRE_WAKE_MS : trail.tier === 10 ? WARP_WAKE_MS : WAKE_MS;
  if (elapsed < 0 || elapsed >= DASH_MS + duration) return;

  const traveling = p.fromX === trail.from && p.x === trail.to && p.y === trail.y && p.dur === DASH_MS;
  const travel = traveling ? Math.min(1, p.t / DASH_MS) : 1;
  const age = duration > 0 ? Math.max(0, (elapsed - DASH_MS) / duration) : 0;
  const length = Math.abs(trail.to - trail.from) * T;
  const direction = Math.sign(trail.to - trail.from);
  const feet = (trail.y + 1) * T + oy;

  ctx.save();
  ctx.translate((trail.from + 0.5) * T + ox, feet - T);
  ctx.scale(direction, 1);
  ctx.globalAlpha = (1 - age) ** 1.5;
  ctx.lineCap = "round";
  const distance = length * travel;
  switch (trail.tier) {
    case WARD_SET:
      drawByeshkDash(ctx, 0, distance, T / 2, travel);
      break;
    case 7:
      drawCinderTrail(ctx, frame, trail.from, trail.y, direction, length, travel, elapsed);
      break;
    case 8:
      drawMithralTrail(ctx, distance, age);
      break;
    case 9:
      drawAdamantineTrail(ctx, distance, age);
      break;
    case 10:
      drawStarmetalWarp(ctx, length, travel, age);
      break;
    default:
      drawSparks(ctx, trail.tier, distance, age);
  }
  ctx.restore();
  return trail.tier;
}

function drawCinderTrail(
  ctx: CanvasRenderingContext2D,
  frame: RenderFrame,
  from: number,
  row: number,
  direction: number,
  length: number,
  travel: number,
  elapsed: number,
) {
  const distance = length * travel;
  for (let x = 0; x <= distance; x += 4) {
    const column = Math.floor(from + 0.5 + (direction * x) / T);
    if (isOpen(frame.g, column, row + 1)) continue;
    const age = Math.max(0, (elapsed - (x / length) * DASH_MS) / FIRE_WAKE_MS);
    if (age >= 1) continue;
    const fade = (1 - age) ** 1.3;
    const flicker = 0.78 + 0.22 * Math.sin(elapsed / 33 + x);
    ctx.globalAlpha = fade * 0.9;
    ctx.fillStyle = "#ff541f";
    ctx.fillRect(x - 2, T - 1.6, 4, 2);
    drawFlame(ctx, x, T - 0.5, 2 + fade, 2 + fade * flicker * (x % 12 ? 7 : 12), 4.5 * (1 - age * 2));
    ctx.fillStyle = "#ffcc67";
    ctx.fillRect(x - age * 7, T - 7 - age * (8 + (x % 12)), 1.3, 1.3);
  }
  if (travel >= 1) return;

  ctx.translate(distance, 0);
  ctx.globalAlpha = 0.92;
  const core = ctx.createRadialGradient(2, 0, 3, 0, 0, 20);
  core.addColorStop(0, "#fff5b4");
  core.addColorStop(0.52, "#ffd253");
  core.addColorStop(0.77, "#ff651e");
  core.addColorStop(1, "#fa2a1000");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(-Math.min(11 + distance, 36), 4);
  ctx.bezierCurveTo(-17, 0, -13, -15, 2, -15);
  ctx.bezierCurveTo(22, -17, 24, 9, 8, 14);
  ctx.bezierCurveTo(-2, 17, -16, 11, -Math.min(11 + distance, 36), 4);
  ctx.fill();
  ctx.strokeStyle = "#fff3b7cd";
  strokeArc(ctx, 1, 0, 16, 13, 0, -1.15, 1.02);
}

function drawMithralTrail(ctx: CanvasRenderingContext2D, distance: number, age: number) {
  for (let i = 0; i < 3; i++) {
    const y = (i - 1) * (4 + age * 9);
    ctx.strokeStyle = i === 1 ? "#e4faffec" : "#85cdfa8f";
    ctx.lineWidth = i === 1 ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.moveTo(0, y + 5);
    ctx.bezierCurveTo(distance * 0.25, y - 10, distance * 0.57, y + 8, distance, y - 4);
    ctx.stroke();
  }
  ctx.fillStyle = "#d2f3ffcf";
  for (let x = 5; x < distance; x += 7) {
    const y = Math.sin(x * 0.41) * (4 + age * 8);
    ctx.fillRect(x - age * 8, y, 3, 1);
  }
}

function drawAdamantineTrail(ctx: CanvasRenderingContext2D, distance: number, age: number) {
  for (let x = 4; x <= distance + 4; x += 9) {
    const front = Math.max(0, 1 - (distance + 4 - x) / 26);
    const reach = 7 + front * 6 + age * 4;
    ctx.beginPath();
    ctx.moveTo(x - 7, -reach);
    ctx.lineTo(x + 2, -reach * 0.45);
    ctx.lineTo(x + 2, reach * 0.45);
    ctx.lineTo(x - 7, reach);
    ctx.lineTo(x - 3, 0);
    ctx.closePath();
    ctx.fillStyle = front > 0.6 ? "#d92b4fd6" : "#9c244a93";
    ctx.fill();
    ctx.strokeStyle = front > 0.6 ? "#ffc2ab" : "#fa5a778f";
    ctx.stroke();
  }
}

function drawSparks(ctx: CanvasRenderingContext2D, tier: number, distance: number, age: number) {
  const set = SETS[tier] ?? SETS[0];
  ctx.strokeStyle = tier === 0 ? "#cbddd4" : (set.accent ?? set.gem ?? set.base);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  for (let x = 2; x < distance; x += 5) {
    const phase = ((x * 7) % 13) / 13;
    const y = (phase - 0.5) * (17 + age * 12);
    switch (tier) {
      case 2:
        ctx.moveTo(x - 4, y - 2);
        ctx.lineTo(x, y);
        ctx.lineTo(x - 4, y + 2);
        break;
      case 3:
        ctx.moveTo(x, y - 3);
        ctx.lineTo(x + 1.7, y);
        ctx.lineTo(x, y + 3);
        ctx.lineTo(x - 1.7, y);
        ctx.closePath();
        break;
      case 4:
        ctx.moveTo(x, y - 1);
        ctx.lineTo(x - 3 - age * 4, y + 4);
        break;
      case 5:
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x - 1, y - 4);
        ctx.lineTo(x + 1, y);
        ctx.lineTo(x + 4, y - 2);
        break;
      default:
        ctx.fillRect(x - age * 7, y + (tier === 1 ? phase * age * 13 + 5 : 0), tier === 1 ? 2 : 6, 1);
    }
  }
  ctx.stroke();
}

export function drawDashImpact(
  ctx: CanvasRenderingContext2D,
  style: ImpactStyle,
  x: number,
  y: number,
  radius: number,
  age: number,
  calm: boolean,
) {
  if (style === "byeshkDash") {
    if (!calm) drawByeshkRune(ctx, x, y, radius, age);
    return true;
  }
  if (style === "starmetalDashHit") {
    drawStarmetalBurst(ctx, x, y, radius, age, calm);
    return true;
  }
  if (style !== "adamantineDashHit") return false;
  const [, light] = IMPACT_PALETTE[style];
  const size = radius * (calm ? 0.72 : 0.35 + (1 - (1 - age) ** 2) * 0.65);
  ctx.save();
  ctx.globalAlpha = (1 - age) ** 1.5;
  ctx.strokeStyle = light;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TURN;
    const dx = Math.cos(angle) * size;
    const dy = Math.sin(angle) * size;
    ctx.moveTo(x + dx * 0.46, y + dy * 0.46);
    ctx.lineTo(x + dx, y + dy);
  }
  ctx.stroke();
  ctx.restore();
  return true;
}

export function drawDashRecharge(ctx: CanvasRenderingContext2D, { g, p, calm }: RenderFrame, x: number, y: number) {
  if (p.nextDash <= 0) return;
  const readyFor = g.now - p.nextDash;
  if (readyFor >= 260 || (calm && readyFor >= 0)) return;
  const charge = Math.max(0, 1 - Math.max(0, -readyFor / dashCooldown(g)));
  const tier = SETS[g.stats.setBonus];
  const color = g.stats.setBonus > 0 ? (tier?.accent ?? tier?.base ?? "#9fe6ff") : "#9fe6ff";
  ctx.save();
  ctx.globalAlpha = readyFor < 0 ? 0.85 : 1 - readyFor / 260;
  ctx.fillStyle = "#1c1410";
  ctx.fillRect(Math.round(x) - 7, Math.round(y) - 1, 14, 4);
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x) - 6, Math.round(y), Math.round(12 * charge), 2);
  ctx.restore();
}
