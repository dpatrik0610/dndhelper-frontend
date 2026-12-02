import { T } from "@features/deepdelve/engine/tiles";
import { frostVentCells, trapCycle, type Trap } from "@features/deepdelve/engine/traps";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import { flickerPose } from "@features/deepdelve/render/traps/poses";
import { drawTrapSprite } from "@features/deepdelve/render/traps/sprites";

const VENTS = {
  frost: { color: "#b3e8ff", width: 5 * T, height: 3 * T, interval: 155, alpha: 0.8 },
  geyser: { color: "#ff9148", width: T, height: 3 * T, interval: 90, alpha: 0.97 },
  draft: { color: "#a99cdb", width: 6 * T, height: 3 * T, interval: 165, alpha: 0.65 },
};

type VentKey = keyof typeof VENTS;
const isVent = (key: Trap["key"]): key is VentKey => key === "frost" || key === "geyser" || key === "draft";

export function drawVent(
  ctx: CanvasRenderingContext2D,
  frame: RenderFrame,
  trap: Trap,
  x: number,
  floor: number,
) {
  const { g, ox, oy, fxNow } = frame;
  const { key } = trap;
  if (!isVent(key)) return false;
  const style = VENTS[key];
  const cycle = trapCycle(g, trap);
  const alert = Boolean(cycle?.warn);
  if (!drawTrapSprite(ctx, key, alert ? 1 : 0, x, floor, T, 9)) {
    ctx.fillStyle = alert ? style.color : "#55535c";
    ctx.fillRect(x - 5, floor - 2, 10, 2);
  }
  if (!alert) return true;
  if (!cycle?.active) {
    ctx.save();
    ctx.globalAlpha = 0.65 + 0.3 * Math.sin(fxNow / 63);
    ctx.fillStyle = style.color;
    ctx.fillRect(x - 2, floor - 9, 1, 3);
    ctx.fillRect(x + 2, floor - 8, 1, 2);
    ctx.restore();
    return true;
  }

  ctx.save();
  if (key === "frost") {
    ctx.beginPath();
    for (const cell of frostVentCells(g, trap.i)) {
      ctx.rect((cell % g.W) * T + ox, Math.floor(cell / g.W) * T + oy, T, T);
    }
    ctx.clip();
  }
  ctx.globalAlpha = style.alpha;
  if (!drawTrapSprite(ctx, key, flickerPose(fxNow, style.interval), x, floor - 2, style.width, style.height)) {
    ctx.globalAlpha *= 0.25;
    ctx.fillStyle = style.color;
    ctx.fillRect(x - style.width / 2, floor - style.height, style.width, style.height);
  }
  ctx.restore();
  return true;
}
