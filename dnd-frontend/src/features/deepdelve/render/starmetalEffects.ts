import { COSMIC_FIRE } from "@features/deepdelve/domain/impacts";
import { strokeArc, TURN } from "@features/deepdelve/render/effectShapes";

const VIOLET = "#a488ff";
const GOLD = "#fff2bc";
const AURA_SPIN_SPEED = 0.16;
const STAR_ORBIT_SPEED = 0.14;
const STAR_ORBIT_VARIANCE = 0.004;

function star(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.quadraticCurveTo(x + 0.35, y - 0.45, x + width, y);
  ctx.quadraticCurveTo(x + 0.35, y + 0.45, x, y + height);
  ctx.quadraticCurveTo(x - 0.35, y + 0.45, x - width, y);
  ctx.quadraticCurveTo(x - 0.35, y - 0.45, x, y - height);
  ctx.fill();
}

export function drawStarmetalAura(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, opacity: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.3 + Math.sin(time * 0.85) * 0.11);
  const flatten = 0.42 + Math.sin(time * 1.2) * 0.07;

  ctx.save();
  ctx.scale(1, 0.64);
  ctx.globalAlpha *= opacity;
  const nebula = ctx.createRadialGradient(0, 0, 8, 0, 0, 35);
  nebula.addColorStop(0, "#5788ff00");
  nebula.addColorStop(0.45, "#746bff29");
  nebula.addColorStop(0.73, "#ad63e22a");
  nebula.addColorStop(1, "#553da400");
  ctx.fillStyle = nebula;
  ctx.fillRect(-35, -35, 70, 70);
  ctx.restore();

  const spin = time * AURA_SPIN_SPEED;
  const alpha = ctx.globalAlpha * opacity;
  const size = 1 + 0.045 * Math.sin(time * 2.3);
  for (let arm = 0; arm < 3; arm++) {
    const start = spin + (arm / 3) * TURN;
    ctx.beginPath();
    ctx.moveTo(Math.cos(start) * 15 * size, Math.sin(start) * 15 * size * flatten);
    for (let i = 1; i <= 30; i++) {
      const progress = i / 30;
      const angle = start + progress * 4.35;
      const radius = (15 + 17 * progress) * size;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius * flatten);
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = arm === 1 ? VIOLET : COSMIC_FIRE.flame;
    ctx.lineWidth = 3.4;
    ctx.globalAlpha = alpha * 0.22;
    ctx.stroke();
    ctx.strokeStyle = arm === 1 ? "#ead7ff" : COSMIC_FIRE.core;
    ctx.lineWidth = arm === 1 ? 0.7 : 1;
    ctx.globalAlpha = alpha * 0.56;
    ctx.stroke();
  }

  for (let i = 0; i < 24; i++) {
    const radius = (17 + ((i * 13) % 19)) * size;
    const angle = i * 2.4 + time * (STAR_ORBIT_SPEED + (30 - radius) * STAR_ORBIT_VARIANCE);
    const z = Math.sin(angle);
    const sx = Math.cos(angle) * radius;
    const sy = z * radius * flatten + Math.sin(i * 3.1 + time * 1.15) * (i % 5);
    const glint = 0.5 + 0.5 * Math.sin(time * 3.7 + i * 2.1);
    ctx.globalAlpha = alpha * (0.38 + glint * 0.45);
    ctx.fillStyle = i % 7 === 0 ? GOLD : i % 3 === 0 ? VIOLET : COSMIC_FIRE.core;
    if (i % 7 === 0) {
      star(ctx, sx, sy, 1.35 + glint, 2.1 + glint * 1.8);
    } else {
      const dot = 0.5 + glint * 0.65;
      ctx.fillRect(sx - dot / 2, sy - dot / 2, dot, dot);
    }
  }
  ctx.restore();
}

export function drawStarmetalWarp(ctx: CanvasRenderingContext2D, length: number, travel: number, age: number) {
  const distance = length * travel;
  const fade = ctx.globalAlpha;
  const fold = Math.sin(travel * Math.PI);
  const twist = travel * TURN + age * 3.5;

  if (distance > 0) {
    const width = 3 + fold * 8 + age * 7;
    const bend = Math.cos(twist) * width * 1.6;
    const color = ctx.createLinearGradient(0, 0, distance, 0);
    color.addColorStop(0, "#6544e449");
    color.addColorStop(0.52, "#5147ca86");
    color.addColorStop(0.88, "#93aaff78");
    color.addColorStop(1, "#e0f6ffbe");
    ctx.fillStyle = color;
    ctx.strokeStyle = "#937bffaf";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(distance * 0.27, bend - width, distance * 0.71, -bend - width * 0.8, distance, 0);
    ctx.bezierCurveTo(distance * 0.71, -bend + width * 0.8, distance * 0.27, bend + width, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = COSMIC_FIRE.core;
    ctx.globalAlpha = fade * 0.76;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(distance * 0.27, bend * 0.62, distance * 0.71, -bend * 0.62, distance, 0);
    ctx.stroke();

    for (let px = 4; px < distance; px += 4) {
      const lane = Math.sin(px * 2.4 + twist);
      const spread = ((px * 17) % 11) / 11;
      const y = lane * (width + age * 15) * spread;
      ctx.fillStyle = px % 12 ? COSMIC_FIRE.core : GOLD;
      ctx.globalAlpha = fade * (0.3 + spread * 0.6);
      ctx.fillRect(px - age * (3 + spread * 8), y, 0.8 + (1 - age) * spread * 4, 0.9);
    }
  }

  const departure = Math.max(0, 1 - travel * 0.62 - age * 1.3);
  const arrival = Math.min(1, Math.max(0, (travel - 0.22) / 0.57)) * (1 - age) ** 2;
  ctx.globalAlpha = fade;
  drawAperture(ctx, 0, departure, twist, -1);
  drawAperture(ctx, length, arrival, -twist, 1);
  if (age > 0) {
    drawStarmetalBurst(ctx, length, 0, 29, age, false);
  } else if (distance > 8) {
    ctx.fillStyle = COSMIC_FIRE.core;
    ctx.globalAlpha = fade * fold * 0.95;
    star(ctx, distance - 8, 2, 2 + fold * 5, 2 + fold * 2);
  }
}

function drawAperture(ctx: CanvasRenderingContext2D, x: number, openness: number, phase: number, facing: number) {
  if (openness <= 0) return;
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(facing * -0.19);
  const width = 1.3 + 8.5 * openness;
  const height = 8 + 13.5 * openness;
  const fade = ctx.globalAlpha * Math.min(1, openness * 3);
  ctx.globalAlpha = fade;
  const horizon = ctx.createLinearGradient(-width, 0, width, 0);
  horizon.addColorStop(0, "#716ddd");
  horizon.addColorStop(0.23, "#130d37");
  horizon.addColorStop(0.66, "#080718");
  horizon.addColorStop(1, "#382867");
  ctx.fillStyle = horizon;
  ctx.beginPath();
  ctx.ellipse(0, 0, width, height, 0, 0, TURN);
  ctx.fill();
  ctx.strokeStyle = "#b68aff69";
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = COSMIC_FIRE.flame;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.strokeStyle = COSMIC_FIRE.core;
  ctx.lineWidth = 0.95;
  strokeArc(ctx, 0, 0, width, height, 0, phase, phase + 1.9);
  ctx.strokeStyle = "#cbabff9e";
  strokeArc(ctx, 0, 0, width + 3.4, height + 1, 0, -phase, -phase + 2.4);
  ctx.fillStyle = COSMIC_FIRE.core;
  for (let i = 0; i < 6; i++) {
    const angle = -phase * 0.7 + i * 2.4;
    const radius = 0.23 + i * 0.09;
    ctx.globalAlpha = fade * (0.25 + i * 0.095);
    ctx.fillRect(Math.cos(angle) * width * radius, Math.sin(angle) * height * radius, 0.75, 0.75);
  }
  ctx.globalAlpha = fade;
  ctx.fillStyle = GOLD;
  star(ctx, facing * width * 0.38, -height * 0.3, 0.9 + openness, 2 + openness * 2);
  ctx.restore();
}

export function drawStarmetalBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  age: number,
  calm: boolean,
) {
  ctx.save();
  ctx.translate(x, y);
  const spread = calm ? 0.67 : 0.37 + 0.63 * (1 - (1 - age) ** 3);
  const size = radius * spread;
  const fade = ctx.globalAlpha * (1 - age) ** 1.45;
  ctx.globalAlpha = fade * 0.48;
  ctx.strokeStyle = VIOLET;
  ctx.lineWidth = calm ? 1 : 2;
  strokeArc(ctx, 0, 0, size, size * 0.54, -0.4);
  ctx.globalAlpha = fade * (calm ? 0.46 : 0.82);
  ctx.strokeStyle = COSMIC_FIRE.core;
  ctx.lineWidth = 0.9;
  strokeArc(ctx, 0, 0, size * 0.86, size * 0.37, 0.45, 0.2, 4.95);
  ctx.fillStyle = GOLD;
  star(ctx, 0, 0, radius * (calm ? 0.11 : 0.22 - age * 0.14), radius * (calm ? 0.16 : 0.53 - age * 0.42));
  if (!calm) {
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4 + age * 0.8;
      const reach = size * (0.64 + ((i * 7) % 11) * 0.057);
      const dx = Math.cos(angle) * reach;
      const dy = Math.sin(angle) * reach * 0.74;
      const tail = 0.75 - (i % 3) * 0.12;
      ctx.strokeStyle = i % 4 === 0 ? GOLD : i % 2 ? COSMIC_FIRE.flame : "#dfcaff";
      ctx.beginPath();
      ctx.moveTo(dx * tail, dy * tail);
      ctx.lineTo(dx, dy);
      ctx.stroke();
    }
  }
  ctx.restore();
}
