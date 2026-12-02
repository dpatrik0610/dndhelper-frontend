import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";
import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";

const textures = new Map<string, ReturnType<typeof rasterTexture>>();

export function drawRasterSprite(
  ctx: CanvasRenderingContext2D,
  art: RasterSprite,
  left: number,
  top: number,
  viewWidth: number,
  flip = false,
) {
  if (left >= viewWidth + 18 || left + art.width <= -18) return false;
  let texture = textures.get(art.url);
  if (!texture) {
    texture = rasterTexture(art.url);
    textures.set(art.url, texture);
  }
  const image = texture();
  if (!image) return false;
  if (flip) {
    ctx.save();
    ctx.translate(left + art.width, top);
    ctx.scale(-1, 1);
    ctx.drawImage(image, 0, 0, art.width, art.height);
    ctx.restore();
  } else {
    ctx.drawImage(image, left, top, art.width, art.height);
  }
  return true;
}
