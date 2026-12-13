import { bombSprite } from "@features/deepdelve/art/supplies";
import { BOMB_RADIUS, STARFALL_FALL_MS, STARFALL_RADIUS, bombCell } from "@features/deepdelve/engine/charges";
import { T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawFireTail, drawStarfallMeteor } from "@features/deepdelve/render/effects";
import { drawDragonBreath, drawDragonFireball, drawFireProjectile } from "@features/deepdelve/render/spellSprites";
import { cached } from "@features/deepdelve/render/sprites";
import { drawBomb } from "@features/deepdelve/render/supplySprites";

export function drawProjectiles(frame: RenderFrame, surface: CanvasSurface) {
  const { g, ox, oy, fxNow } = frame;
  const { ctx, draw } = surface;
  const ring = (i: number, color: string, alpha: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc((i % g.W) * T + 8 + ox, Math.floor(i / g.W) * T + 8 + oy, (BOMB_RADIUS + 0.5) * T, 0, Math.PI * 2);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 3]);
    ctx.lineDashOffset = -fxNow / 33;
    ctx.stroke();
    ctx.restore();
  };
  for (const f of g.fuses) {
    const left = f.at - g.now;
    const urgent = left < 700;
    const blink = Math.floor(fxNow / (urgent ? 70 : 180)) % 2 === 0;
    ring(f.i, "#ff5a3a", blink ? 0.7 : 0.3);
    const x = (f.i % g.W) * T + ox + 8;
    const y = Math.floor(f.i / g.W) * T + oy + 11;
    if (!drawBomb(ctx, x, y, fxNow, true, urgent)) {
      draw(cached("bomb", bombSprite), x - 4, y - 3);
      ctx.fillStyle = "#fff3a0";
      if (blink) ctx.fillRect(x + 2, y - 4, 2, 2);
    }
  }
  for (const meteor of g.fallingMeteors) {
    drawStarfallMeteor(
      ctx,
      (meteor.i % g.W + 0.5) * T + ox,
      (Math.floor(meteor.i / g.W) + 0.5) * T + oy,
      STARFALL_RADIUS * T,
      (g.now - meteor.at) / STARFALL_FALL_MS,
      frame.calm,
    );
  }
  if (g.bombArmed && !g.camp) {
    const at = bombCell(g);
    const h = g.hover;
    const hi = h ? Math.floor(h.y) * g.W + Math.floor(h.x) : -1;
    if (hi >= 0) {
      ring(hi, at >= 0 ? "#ffb347" : "#8a8494", 0.5 + 0.25 * Math.sin(fxNow / 120));
      const x = (hi % g.W) * T + ox + 8;
      const y = Math.floor(hi / g.W) * T + oy + 11;
      const alpha = at >= 0 ? 0.8 : 0.35;
      ctx.globalAlpha = alpha;
      if (!drawBomb(ctx, x, y, fxNow, false)) draw(cached("bomb", bombSprite), x - 4, y - 3, false, alpha);
      ctx.globalAlpha = 1;
    }
  }

  for (const b of g.bolts) {
    const bx = Math.round(b.x * T + ox);
    const by = Math.round(b.y * T + oy);
    if (b.dragon) {
      if (b.origin) drawDragonBreath(ctx, b.origin.x * T + ox, b.origin.y * T + oy, bx, by, fxNow);
      drawDragonFireball(ctx, bx, by, fxNow);
      continue;
    }
    drawFireProjectile(ctx, bx, by, b.vx, b.vy, fxNow, b.big, b.cosmic);
  }
  for (const b of g.lobs) {
    const bx = Math.round(b.x * T + ox);
    const by = Math.round(b.y * T + oy);
    if (drawBomb(ctx, bx, by, fxNow, true, true)) continue;
    const spin = Math.floor(fxNow / 60) % 4;
    ctx.fillStyle = "#1a1418";
    ctx.fillRect(bx - 2, by - 2, 5, 5);
    ctx.fillStyle = "#4a4250";
    ctx.fillRect(bx - 1, by - 1, 2, 2);
    ctx.fillStyle = spin % 2 ? "#ffd23f" : "#ff6a2a";
    ctx.fillRect(bx + [0, 2, 0, -3][spin], by + [-4, 0, 3, 0][spin], 1, 1);
  }
  for (const s of g.spits) {
    const sx = Math.round(s.x * T + ox);
    const sy = Math.round(s.y * T + oy);
    drawFireTail(ctx, sx, sy, s.vx, s.vy, 33, fxNow);
    ctx.fillStyle = "#8a1a10";
    ctx.fillRect(sx - 5, sy - 3, 11, 7);
    ctx.fillRect(sx - 3, sy - 5, 7, 11);
    ctx.fillStyle = "#ff5a2a";
    ctx.fillRect(sx - 3, sy - 3, 7, 7);
    ctx.fillStyle = "#fff3a0";
    ctx.fillRect(sx - 1, sy - 1, 3, 3);
  }
}
