import { drawLandmarks, drawOutpost } from "@features/deepdelve/render/buildings/landmarks";
import { drawCliff } from "@features/deepdelve/render/scenery/cliff";
import { anvilTop, SUMMIT } from "@features/deepdelve/render/scenery/ground";
import { ANVIL_PEAK, type Ctx } from "@features/deepdelve/render/scenery/layout";
import { moonAt } from "@features/deepdelve/render/scenery/sky";

export function islandBack(ctx: Ctx, now: number, ox: number, gy: number, VW: number, fxNow: number) {
  const m = moonAt(VW, ox);
  const hy = gy - 30;
  const sea = ctx.createLinearGradient(0, hy, 0, gy);
  sea.addColorStop(0, "#252c5a");
  sea.addColorStop(1, "#0c1030");
  ctx.fillStyle = sea;
  ctx.fillRect(0, hy, VW, gy - hy);
  ctx.fillStyle = "#3a4478";
  ctx.fillRect(0, hy, VW, 1);
  ctx.fillStyle = "#c8c8e8";
  for (let y = hy + 2; y < gy - 4; y += 3) {
    const w = 3 + ((y * 7) % 5);
    const jitter = Math.round(Math.sin(now / 420 + y * 1.3) * 3);
    ctx.globalAlpha = 0.12 + 0.12 * ((y * 5) % 3);
    ctx.fillRect(m.x - w + jitter, y, w, 1);
    ctx.fillRect(m.x + 2 - jitter, y + 1, w - 2, 1);
  }
  ctx.globalAlpha = 1;

  const far = Math.round(ox * 0.15);
  ctx.fillStyle = "#121633";
  for (let x = 0; x < VW; x++) {
    const wx = x - far;
    if (wx < 420 || wx > 640) continue;
    const h = Math.round(4 + Math.sin((wx - 420) / 70) * 3 + Math.sin(wx / 7) * 0.7);
    ctx.fillRect(x, hy - h, 1, h);
  }
  drawOutpost(ctx, fxNow, 590 + far, hy - 4, VW);

  const mid = Math.round(ox * 0.45);
  for (let x = 0; x < VW; x++) {
    const wx = x - mid;
    const top = anvilTop(wx, gy);
    if (top >= gy) continue;
    ctx.fillStyle = "#1a1530";
    ctx.fillRect(x, top, 1, gy - top);
    const lit = wx > SUMMIT;
    if (lit) {
      ctx.fillStyle = "#26203c";
      ctx.fillRect(x, top, 1, Math.min(gy - top, Math.round(26 + Math.sin(wx / 11) * 6)));
    }
    const snow = Math.round((gy - top - ANVIL_PEAK + 26) * 0.7 + Math.sin(wx / 3.1) * 2 + Math.sin(wx / 7) * 2);
    if (snow > 0) {
      ctx.fillStyle = lit ? "#c8cae6" : "#8a8cb2";
      ctx.fillRect(x, top, 1, snow);
      ctx.fillStyle = lit ? "#6a6c96" : "#4a4a72";
      ctx.fillRect(x, top + snow, 1, 1);
    }
  }

  const dune = Math.round(ox * 0.3);
  ctx.fillStyle = "#151024";
  for (let x = 0; x < VW; x += 2) {
    const h = Math.round(Math.sin((x - dune) / 31) * 2 + Math.sin((x - dune) / 9) * 1);
    ctx.fillRect(x, gy - 5 - h, 2, 7 + h);
  }
}

export function islandNear(ctx: Ctx, now: number, ox: number, gy: number, VW: number, fxNow: number) {
  drawCliff(ctx, now, ox, gy, VW);
  drawLandmarks(ctx, fxNow, ox, gy, VW);
}
