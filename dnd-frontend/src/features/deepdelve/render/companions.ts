import { petSprite, zGlyph } from "@features/deepdelve/art/pets";
import { SWORD_SWING_MS } from "@features/deepdelve/engine/combat";
import { T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { cached, toCanvas } from "@features/deepdelve/render/sprites";

export function drawCompanions(frame: RenderFrame, surface: CanvasSurface) {
  const { g, ox, oy, calm } = frame;
  const { ctx, draw } = surface;
  const pet = g.petActor;
  if (pet) {
    const sprite = cached(`pet${pet.key}`, () => petSprite(pet.art));
    const h = sprite.length;
    const fly = !!pet.art.fly && !g.asleep;
    const swinging = g.now < pet.hopUntil;
    const hop = swinging && !pet.art.cleave ? 3 : 0;
    const bob = fly ? Math.round(Math.sin(g.now / 160) * 2) : 0;
    const x = pet.px * T + ox;
    const y = (pet.py + 1) * T - h + oy - hop + bob;
    if (pet.art.cleave && swinging && !calm) {
      const frame = toCanvas(sprite);
      const progress = 1 - (pet.hopUntil - g.now) / SWORD_SWING_MS;
      ctx.save();
      ctx.translate(Math.round(x + frame.width / 2), Math.round(y + h / 2));
      ctx.rotate(pet.face * (-0.95 + 2.25 * progress));
      ctx.drawImage(frame, -frame.width / 2, -h / 2);
      ctx.restore();
    } else {
      draw(sprite, x, y, pet.face < 0);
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
