import { effectUrl } from "@features/deepdelve/art/effectSprites";
import { drawStripFrame, loadFrameStrip } from "@features/deepdelve/render/frameStrip";

const torch = loadFrameStrip(effectUrl("torch"));
const holyTorch = loadFrameStrip(effectUrl("holy-torch"));
const bomb = loadFrameStrip(effectUrl("bomb"));

export function drawTorch(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, holy = false) {
  const image = (holy ? holyTorch : torch)?.();
  return drawStripFrame(ctx, image, Math.floor(now / 120) % 4, x - 3, y, 6, 12);
}

export function drawBomb(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, lit: boolean, urgent = false) {
  const pose = lit ? 1 + (Math.floor(now / (urgent ? 65 : 125)) % 3) : 0;
  return drawStripFrame(ctx, bomb?.(), pose, x - 5, y - 5, 10, 10);
}
