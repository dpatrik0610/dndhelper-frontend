import type { Game } from "@features/deepdelve/engine/model";
import { playerPos } from "@features/deepdelve/engine/coordinates";
import { T } from "@features/deepdelve/engine/tiles";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { FINE } from "@features/deepdelve/render/sprites";

export function projectFrame(g: Game, surface: CanvasSurface, calm: boolean) {
  const { canvas, ctx, dark } = surface;
  const VW = canvas.width / FINE;
  const VH = canvas.height / FINE;
  ctx.setTransform(FINE, 0, 0, FINE, 0, 0);
  if (dark.width !== VW || dark.height !== VH) {
    dark.width = VW;
    dark.height = VH;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#030206";
  ctx.fillRect(0, 0, VW, VH);

  const p = g.player;
  const fxNow = calm ? 0 : g.now;
  const pos = playerPos(g);
  const camX = (pos.x + 0.5) * T - VW / 2;
  const camY = pos.y * T - VH / 2;
  const quake = !calm && g.now < g.shakeUntil ? g.shakeMag : 0;
  const ox = -Math.round(camX) + Math.round((Math.random() - 0.5) * 2 * quake);
  const oy = -Math.round(camY) + Math.round((Math.random() - 0.5) * 2 * quake);
  const c0 = Math.max(0, Math.floor(camX / T));
  const c1 = Math.min(g.W - 1, Math.ceil((camX + VW) / T));
  const r0 = Math.max(0, Math.floor(camY / T));
  const r1 = Math.min(g.H - 1, Math.ceil((camY + VH) / T));
  const d = g.depth;
  const flick = Math.floor(g.now / 120) % 2 === 0;
  const lx = g.liftX * T + ox;
  const ly = (g.liftY + 1) * T + oy;

  return { g, p, pos, camX, camY, ox, oy, c0, c1, r0, r1, d, flick, lx, ly, VW, VH, fxNow, calm };
}

export type RenderFrame = ReturnType<typeof projectFrame>;
