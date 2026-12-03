import { petSprite, zGlyph } from "@features/deepdelve/art/pets";
import { SWORD_SWING_MS } from "@features/deepdelve/engine/combat";
import { PET_HOP_MS } from "@features/deepdelve/engine/companions";
import { T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawCompanionSprite } from "@features/deepdelve/render/companionSprites";
import { cached, toCanvas } from "@features/deepdelve/render/sprites";

export function drawCompanions(frame: RenderFrame, surface: CanvasSurface) {
  const { g, ox, oy, calm, fxNow, p } = frame;
  const { ctx, draw } = surface;
  const pet = g.petActor;
  if (pet) {
    const sprite = cached(`pet${pet.key}`, () => petSprite(pet.art));
    const w = sprite[0].length;
    const h = sprite.length;
    const fly = !!pet.art.fly && !g.asleep;
    const swinging = g.now < pet.hopUntil;
    const hop = swinging && !pet.art.cleave ? 3 : 0;
    const bob = fly ? Math.round(Math.sin(fxNow / 160) * 2) : 0;
    const x = pet.px * T + ox;
    const y = (pet.py + 1) * T - h + oy - hop + bob;
    const moving = fly || p.t < p.dur || Math.abs(p.x - pet.px) > 1.6;
    const pose = swinging ? 3 : calm || g.asleep || !moving ? 0 : 1 + (Math.floor(fxNow / 125) % 2);
    if (pet.art.cleave && swinging && !calm) {
      const progress = 1 - (pet.hopUntil - g.now) / SWORD_SWING_MS;
      ctx.save();
      ctx.translate(Math.round(x + w / 2), Math.round(y + h / 2));
      ctx.rotate(pet.face * (-0.95 + 2.25 * progress));
      if (!drawCompanionSprite(ctx, pet.key, pose, -w / 2, -h / 2, w, h, false)) {
        ctx.drawImage(toCanvas(sprite), -w / 2, -h / 2);
      }
      ctx.restore();
    } else if (!drawCompanionSprite(ctx, pet.key, pose, x, y, w, h, pet.face < 0)) {
      draw(sprite, x, y, pet.face < 0);
    }
    if (swinging && pet.lickTarget) {
      const startX = x + w / 2 + pet.face * 3;
      const startY = y + h * 0.65;
      const reach = calm ? 1 : (pet.hopUntil - g.now) / PET_HOP_MS;
      const endX = startX + ((pet.lickTarget.x + 0.5) * T + ox - startX) * reach;
      const endY = startY + ((pet.lickTarget.y + 0.5) * T + oy - startY) * reach;
      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo((startX + endX) / 2, (startY + endY) / 2 + 5 * reach, endX, endY);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#932d49";
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#f07a8a";
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const z of g.zs)
    draw(
      cached(`z${z.big}`, () => zGlyph(z.big, "#e6e8ff")),
      z.x + ox,
      z.y + oy,
    );
  for (const q of g.parts) {
    if (q.pickup && calm) continue;
    ctx.fillStyle = q.color;
    ctx.globalAlpha = Math.min(1, q.life / (q.pickup ? 60 : 120));
    const width = q.pickup || (!calm && q.life > 210 && Math.abs(q.vx) + Math.abs(q.vy) > 2.6) ? 2 : 1;
    ctx.fillRect(Math.round(q.x + ox), Math.round(q.y + oy), width, q.pickup ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}
