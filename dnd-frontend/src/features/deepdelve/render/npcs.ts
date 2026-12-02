import type { NpcSprite } from "@features/deepdelve/art/npcs";
import { drawRasterSprite } from "@features/deepdelve/render/rasterSprites";

export function drawNpc(
  ctx: CanvasRenderingContext2D,
  art: NpcSprite,
  x: number,
  ground: number,
  viewWidth: number,
  now: number,
  flip = false,
) {
  const phase = now / art.idleMs;
  const left = x - Math.floor(art.width / 2);
  const top = ground - art.height - (Math.sin(phase) > 0.65 ? 1 : 0);
  if (!drawRasterSprite(ctx, art, left, top, viewWidth, flip) || !art.accent) return;

  const { x: dx, y, color } = art.accent;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.35 + Math.cos(phase * 5) * 0.2;
  ctx.fillRect(left + (flip ? art.width - 1 - dx : dx), top + y, 1, 1);
  ctx.globalAlpha = 1;
}
