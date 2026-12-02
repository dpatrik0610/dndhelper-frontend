import { effectUrl } from "@features/deepdelve/art/effectSprites";
import { loadFrameStrip } from "@features/deepdelve/render/frameStrip";

export function loadEffectAtlas(name: string, columns: number, rows: number) {
  const load = loadFrameStrip(effectUrl(name));
  if (typeof Image !== "undefined") load?.();

  return (
    ctx: CanvasRenderingContext2D,
    index: number,
    x: number,
    y: number,
    width: number,
    height: number,
    opacity: number,
    flip = false,
  ) => {
    const image = load?.();
    if (!image) return false;

    const sw = image.naturalWidth / columns;
    const sh = image.naturalHeight / rows;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(image, (index % columns) * sw, Math.floor(index / columns) * sh, sw, sh,
      -Math.round(width / 2), -Math.round(height / 2), width, height);
    ctx.restore();
    return true;
  };
}
