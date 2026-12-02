import { DIAMOND_ART, mineTextureUrl, ORE_SPRITES } from "@features/deepdelve/art/mineTiles";
import { mix } from "@features/deepdelve/art/pixel";
import { chestSprite } from "@features/deepdelve/art/supplies";
import { oreTile, stoneTile } from "@features/deepdelve/art/terrain";
import type { Game } from "@features/deepdelve/engine/model";
import {
  BEDROCK, DIAMOND_CELL, GEODE_SHELL, GILDED_CHEST, IRON_CHEST, isGeode, LEDGER, OPEN, oreOf, SEAL, T,
} from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawEnemyFrame, MIMIC_ART } from "@features/deepdelve/render/enemySprites";
import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";
import { cached, FINE } from "@features/deepdelve/render/sprites";
import { diamondTile, geodeGrid, ledgerMark, sealMark } from "@features/deepdelve/render/terrain";

const TILE_PIXELS = T * FINE;
const ROCK_CELLS = 4;
const ROCK_PERIOD = TILE_PIXELS * ROCK_CELLS;
const GEODE_CELLS = 5;

const textureFor = (url: string | undefined) => url ? rasterTexture(url) : undefined;
const stone = textureFor(mineTextureUrl("stone"));
const geode = textureFor(mineTextureUrl("geode"));
const ladder = textureFor(mineTextureUrl("ladder"));
const ironChest = textureFor(mineTextureUrl("iron-chest"));
const gildedChest = textureFor(mineTextureUrl("gilded-chest"));
const diamond = textureFor(DIAMOND_ART?.url);
const ores = ORE_SPRITES.map((art) => textureFor(art?.url));

export const mineStone = () => stone?.();

export function drawMineLadder(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const image = ladder?.();
  if (!image) return false;
  ctx.drawImage(image, x, y, T, T);
  return true;
}

function drawChest(surface: CanvasSurface, cell: number, x: number, y: number) {
  const tier = cell === GILDED_CHEST ? 2 : cell === IRON_CHEST ? 1 : 0;
  const box = tier === 2 ? gildedChest?.() : tier === 1 ? ironChest?.() : undefined;
  if (box) {
    surface.ctx.drawImage(box, x, y, T, T);
    return;
  }
  if (tier === 0 && drawEnemyFrame(surface.ctx, MIMIC_ART, 0, x, y, T, T)) return;
  const fallback = cached(`chest${tier}`, () => chestSprite(tier));
  surface.draw(fallback, x, y + T - fallback.length);
}

function drawGeode(surface: CanvasSurface, g: Game, i: number, center: number, x: number, y: number) {
  const image = geode?.();
  if (!image) {
    surface.draw(geodeGrid(g, i, center), x, y);
    return;
  }
  const large = g.map[i] === GEODE_SHELL || g.map[i + 1] === GEODE_SHELL || g.map[i - 1] === GEODE_SHELL;
  if (!large) {
    surface.ctx.drawImage(image, x, y, T, T);
    return;
  }
  const dx = i % g.W - center % g.W + 2;
  const dy = Math.floor(i / g.W) - Math.floor(center / g.W) + 2;
  const size = image.naturalWidth / GEODE_CELLS;
  surface.ctx.drawImage(image, dx * size, dy * size, size, size, x, y, T, T);
}

export function drawMineTile(
  surface: CanvasSurface, rock: HTMLImageElement | undefined, { g, ox, oy }: RenderFrame,
  col: number, row: number, center: number, chest: boolean,
) {
  const i = row * g.W + col;
  const x = col * T + ox;
  const y = row * T + oy;
  const cell = g.map[i];
  const depth = g.depth;
  const layer = chest || cell === OPEN ? 1 : cell === BEDROCK ? 2 : 0;
  if (rock) {
    const sx = (depth - 1) * ROCK_PERIOD + (col % ROCK_CELLS) * TILE_PIXELS;
    const sy = layer * ROCK_PERIOD + (row % ROCK_CELLS) * TILE_PIXELS;
    surface.ctx.drawImage(rock, sx, sy, TILE_PIXELS, TILE_PIXELS, x, y, T, T);
  } else {
    const v = (col * 7 + row * 13) % 4;
    const grid = cached(`mine-stone:${depth}:${layer}:${v}`, () => {
      const base = stoneTile(depth, v + [11, 0, 21][layer]);
      if (layer === 0) return base;
      const shade = layer === 1 ? "#07060a" : "#000000";
      const amount = layer === 1 ? 0.74 : 0.62;
      return base.map((line) => line.map((color) => mix(color as string, shade, amount)));
    });
    surface.draw(grid, x, y);
  }

  if (chest) drawChest(surface, cell, x, y);
  else if (cell === SEAL) surface.draw(sealMark, x, y);
  else if (cell === LEDGER) surface.draw(ledgerMark, x, y);
  else if (isGeode(cell)) drawGeode(surface, g, i, center, x, y);
  else if (cell === DIAMOND_CELL) {
    const image = diamond?.();
    if (image) surface.ctx.drawImage(image, x, y, T, T);
    else surface.draw(cached(`diamond${depth}`, () => diamondTile(depth)), x, y);
  } else {
    const ore = oreOf(cell);
    if (ore < 0) return;
    const image = ores[ore]?.();
    if (image) surface.ctx.drawImage(image, x, y, T, T);
    else surface.draw(cached(`o${depth}-${ore}`, () => oreTile(ore, depth)), x, y);
  }
}
