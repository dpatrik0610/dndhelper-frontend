import { effectUrl } from "@features/deepdelve/art/effectSprites";
import { COSMIC_FIRE, type ImpactStyle } from "@features/deepdelve/domain/impacts";
import { drawStripFrame, loadFrameStrip } from "@features/deepdelve/render/frameStrip";

const SPELLS = {
  firebolt: { width: 23, height: 9, head: 5, color: "#ffad4e" },
  fireball: { width: 34, height: 15, head: 8, color: "#ff8c43" },
  "starmetal-fireball": { width: 36, height: 15, head: 8, color: COSMIC_FIRE.flame },
};

const flight = {
  firebolt: loadFrameStrip(effectUrl("firebolt")),
  fireball: loadFrameStrip(effectUrl("fireball")),
  "starmetal-fireball": loadFrameStrip(effectUrl("starmetal-fireball")),
};
const fireImpact = loadFrameStrip(effectUrl("fire-impact"));
const starImpact = loadFrameStrip(effectUrl("starmetal-impact"));
const bombImpact = loadFrameStrip(effectUrl("bomb-impact"));

const spellKey = (big: boolean, cosmic: boolean) => (cosmic ? "starmetal-fireball" : big ? "fireball" : "firebolt");

export function drawFireProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  now: number,
  big: boolean,
  cosmic: boolean,
) {
  const key = spellKey(big, cosmic);
  const style = SPELLS[key];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(vy, vx));
  if (
    !drawStripFrame(
      ctx,
      flight[key]?.(),
      Math.floor(now / 75) % 4,
      style.head - style.width,
      -style.height / 2,
      style.width,
      style.height,
    )
  ) {
    ctx.fillStyle = style.color;
    ctx.fillRect(-style.width * 0.6, -1, style.width * 0.6, 2);
    ctx.fillRect(-style.head / 2, -style.head / 2, style.head, style.head);
  }
  ctx.restore();
}

export function drawDragonFireball(ctx: CanvasRenderingContext2D, x: number, y: number, now: number) {
  const pulse = 0.85 + Math.sin(now / 70) * 0.15;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 13 * pulse);
  glow.addColorStop(0, "#ffffff");
  glow.addColorStop(0.35, "#a8e8ff");
  glow.addColorStop(1, "rgba(53,130,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 13 * pulse, 0, Math.PI * 2);
  ctx.fill();
}

export function drawDragonBreath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  toX: number,
  toY: number,
  now: number,
) {
  const dx = toX - x;
  const dy = toY - y;
  const length = Math.hypot(dx, dy);
  if (length < 2) return;
  const wobble = Math.sin(now / 34) * Math.min(7, length * 0.06);
  const controlX = (x + toX) / 2 - (dy / length) * wobble;
  const controlY = (y + toY) / 2 + (dx / length) * wobble;
  ctx.save();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(controlX, controlY, toX, toY);
  ctx.strokeStyle = "#378dff";
  ctx.globalAlpha = 0.6 + Math.sin(now / 45) * 0.12;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = "#83dfff";
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = "#efffff";
  ctx.globalAlpha = 0.82;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawSpellCharge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  charge: number,
  fade: number,
  now: number,
  big: boolean,
  cosmic: boolean,
) {
  if (fade <= 0) return;
  const size = Math.round(3 + charge * (big ? 11 : 7));
  const image = (cosmic ? starImpact : fireImpact)?.();
  ctx.save();
  ctx.globalAlpha = fade * (0.32 + charge * 0.62);
  if (!drawStripFrame(ctx, image, Math.floor(now / 90) % 2, x - size / 2, y - size / 2, size, size)) {
    ctx.fillStyle = SPELLS[spellKey(big, cosmic)].color;
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }
  ctx.restore();
}

export function drawSpellImpact(
  ctx: CanvasRenderingContext2D,
  style: ImpactStyle,
  x: number,
  y: number,
  radius: number,
  age: number,
  calm: boolean,
) {
  const load =
    style === "singularity"
      ? starImpact
      : style === "bomb"
        ? bombImpact
        : style === "fire" || style === "fireball"
          ? fireImpact
          : undefined;
  const image = load?.();
  if (!image) return false;
  const size = Math.round(radius * 2 * (calm ? 0.82 : 0.45 + 0.55 * (1 - (1 - age) ** 2)));
  const frame = calm ? 1 : Math.min(3, Math.floor(age * 4));
  ctx.save();
  ctx.globalAlpha = (1 - age) ** 0.75;
  drawStripFrame(ctx, image, frame, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
  ctx.restore();
  return true;
}
