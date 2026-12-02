import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";

const FRAMES = 4;

export const loadFrameStrip = (url: string | undefined) => url ? rasterTexture(url) : undefined;

export function drawStripFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  frame: number,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  if (!image) return false;
  const sw = image.naturalWidth / FRAMES;
  ctx.drawImage(image, frame * sw, 0, sw, image.naturalHeight, x, y, width, height);
  return true;
}
