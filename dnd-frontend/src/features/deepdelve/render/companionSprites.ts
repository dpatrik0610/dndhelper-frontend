import { companionStrip } from "@features/deepdelve/art/companionSprites";
import { drawStripFrame, loadFrameStrip } from "@features/deepdelve/render/frameStrip";

const strips = new Map<string, NonNullable<ReturnType<typeof loadFrameStrip>>>();

export function drawCompanionSprite(
  ctx: CanvasRenderingContext2D, key: string, pose: number, x: number, y: number, width: number, height: number,
  flip: boolean,
) {
  let load = strips.get(key);
  if (!load) {
    load = loadFrameStrip(companionStrip(key));
    if (!load) return false;
    strips.set(key, load);
  }
  const image = load();
  if (!image) return false;
  ctx.save();
  ctx.translate(Math.round(x) + (flip ? width : 0), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  drawStripFrame(ctx, image, pose, 0, 0, width, height);
  ctx.restore();
  return true;
}
