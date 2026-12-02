import { ANVIL_PEAK, type Ctx, ridge } from "@features/deepdelve/render/scenery/layout";
import { FINE } from "@features/deepdelve/render/sprites";

export const SUMMIT = 96;

export const anvilTop = (wx: number, gy: number) => {
  const d = Math.abs(wx - SUMMIT);
  const top = gy - ANVIL_PEAK + d ** 1.25 * 0.22 + ridge(wx, wx < SUMMIT ? 1 : 2) * Math.min(1, d / 20) * 1.6;
  return Math.min(gy, Math.round(top));
};

export const GROUND_WIDTH = 256;
export const GROUND_HEIGHT = 200;
export const GROUND_LIP = 2;
export const DEEP_SOIL = "#1d1612";

interface GroundTexture {
  source?: HTMLImageElement;
  tile: HTMLCanvasElement;
}

let texture: GroundTexture | undefined;

export function groundTile(source?: HTMLImageElement) {
  if (texture && texture.source === source) return texture.tile;

  const tile = document.createElement("canvas");
  tile.width = GROUND_WIDTH * FINE;
  tile.height = GROUND_HEIGHT * FINE;
  const ctx = tile.getContext("2d");
  if (ctx) {
    ctx.scale(FINE, FINE);
    ctx.imageSmoothingEnabled = false;
    if (source) {
      ctx.drawImage(source, 0, 0, GROUND_WIDTH, GROUND_HEIGHT);
    } else {
      ctx.fillStyle = DEEP_SOIL;
      ctx.fillRect(0, 0, GROUND_WIDTH, GROUND_HEIGHT);
      ctx.fillStyle = "#47382d";
      ctx.fillRect(0, 2, GROUND_WIDTH, 24);
      ctx.fillStyle = "#556649";
      ctx.fillRect(0, 0, GROUND_WIDTH, 2);
    }
  }
  texture = { source, tile };
  return tile;
}

export function islandGround(ctx: Ctx, tile: HTMLCanvasElement, ox: number, gy: number, right: number, height: number) {
  if (right <= 0) return;
  const top = gy - GROUND_LIP;
  ctx.fillStyle = DEEP_SOIL;
  ctx.fillRect(0, top + GROUND_HEIGHT, right, Math.max(0, height - top - GROUND_HEIGHT));

  for (let x = (ox % GROUND_WIDTH) - GROUND_WIDTH; x < right; x += GROUND_WIDTH) {
    const width = Math.min(GROUND_WIDTH, right - x);
    ctx.drawImage(tile, 0, 0, width * FINE, tile.height, x, top, width, GROUND_HEIGHT);
  }
}
