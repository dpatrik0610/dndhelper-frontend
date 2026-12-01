import { bombSprite } from "@features/deepdelve/art/supplies";
import { BOMB_RADIUS, bombCell } from "@features/deepdelve/engine/charges";
import { T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawFireTail } from "@features/deepdelve/render/effects";
import { COSMIC_FIRE } from "@features/deepdelve/domain/impacts";
import { cached } from "@features/deepdelve/render/sprites";

export function drawProjectiles(frame: RenderFrame, surface: CanvasSurface) {
  const { g, ox, oy, fxNow } = frame;
  const { ctx, draw } = surface;
  const ring = (i: number, color: string, alpha: number) => {
    ctx.beginPath();
    ctx.arc((i % g.W) * T + 8 + ox, Math.floor(i / g.W) * T + 8 + oy, (BOMB_RADIUS + 0.5) * T, 0, Math.PI * 2);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  for (const f of g.fuses) {
    const left = f.at - g.now;
    const blink = Math.floor(g.now / (left < 700 ? 70 : 180)) % 2 === 0;
    ring(f.i, "#ff5a3a", blink ? 0.7 : 0.3);
    const fx = (f.i % g.W) * T + ox + 4;
    const fy = Math.floor(f.i / g.W) * T + oy + 8;
    draw(cached("bomb", bombSprite), fx, fy);
    if (blink) {
      ctx.fillStyle = "#fff3a0";
      ctx.fillRect(fx + 6, fy - 1, 2, 2);
    }
  }
  if (g.bombArmed && !g.camp) {
    const at = bombCell(g);
    const h = g.hover;
    const hi = h ? Math.floor(h.y) * g.W + Math.floor(h.x) : -1;
    if (hi >= 0) {
      ring(hi, at >= 0 ? "#ffb347" : "#8a8494", 0.5 + 0.25 * Math.sin(g.now / 120));
      draw(
        cached("bomb", bombSprite),
        (hi % g.W) * T + ox + 4,
        Math.floor(hi / g.W) * T + oy + 8,
        false,
        at >= 0 ? 0.8 : 0.35,
      );
    }
  }

  for (const b of g.bolts) {
    const bx = Math.round(b.x * T + ox);
    const by = Math.round(b.y * T + oy);
    drawFireTail(ctx, bx, by, b.vx, b.vy, b.big ? 27 : 14, fxNow, b.cosmic);
    if (b.big) {
      ctx.fillStyle = b.cosmic ? COSMIC_FIRE.shadow : "#c22a1a";
      ctx.fillRect(bx - 4, by - 2, 9, 5);
      ctx.fillRect(bx - 2, by - 4, 5, 9);
      ctx.fillRect(bx - 3, by - 3, 7, 7);
      ctx.fillStyle = b.cosmic ? COSMIC_FIRE.flame : "#ff6a2a";
      ctx.fillRect(bx - 2, by - 2, 5, 5);
      ctx.fillStyle = b.cosmic ? COSMIC_FIRE.core : "#fff3a0";
      ctx.fillRect(bx - 1, by - 1, 3, 3);
      continue;
    }
    ctx.fillStyle = "#ff8a2a";
    ctx.fillRect(bx - 2, by - 1, 5, 3);
    ctx.fillRect(bx - 1, by - 2, 3, 5);
    ctx.fillStyle = "#fff3a0";
    ctx.fillRect(bx - 1, by - 1, 3, 3);
  }
  for (const b of g.lobs) {
    const bx = Math.round(b.x * T + ox);
    const by = Math.round(b.y * T + oy);
    const spin = Math.floor(g.now / 60) % 4;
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
