import { DEEP_SOIL, GROUND_HEIGHT, GROUND_LIP, GROUND_WIDTH } from "@features/deepdelve/render/scenery/ground";
import { CAMP } from "@features/deepdelve/engine/camp";
import { type Ctx, hash, LIGHTHOUSE, T } from "@features/deepdelve/render/scenery/layout";
import { FINE } from "@features/deepdelve/render/sprites";

export const SHORE = LIGHTHOUSE + 20;
export const WATER = 6;
const DOCK = { from: SHORE + 12, to: CAMP.W * T + 8 };
export const DOCK_LAMP = DOCK.from + 18;

const DEPTH = 118;
const BEACH_WIDTH = 36;
const BEACH_DROP = 18;
const BANK_WIDTH = 116;
const SEABED_BASE = GROUND_HEIGHT - GROUND_LIP;
const SHORE_TOP = -GROUND_LIP;
const DOCK_TOP = -30;
const OPEN_SEA_TILE = GROUND_WIDTH;
const STRIP_WIDTH = Math.ceil((DOCK.to - SHORE + GROUND_WIDTH) / GROUND_WIDTH) * GROUND_WIDTH;

function bedDepthAt(worldX: number) {
  const distance = Math.max(0, worldX - SHORE);
  const drop = distance <= BEACH_WIDTH
    ? (distance * BEACH_DROP) / BEACH_WIDTH
    : BEACH_DROP + ((distance - BEACH_WIDTH) * (DEPTH + GROUND_LIP - BEACH_DROP)) / BANK_WIDTH;
  return Math.min(DEPTH, SHORE_TOP + Math.round(drop));
}

export function pixelLine(ctx: Ctx, x0: number, y0: number, x1: number, y1: number) {
  const length = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let k = 0; k <= length; k++) {
    ctx.fillRect(Math.round(x0 + ((x1 - x0) * k) / length), Math.round(y0 + ((y1 - y0) * k) / length), 1, 1);
  }
}

function paintLayer(width: number, top: number, bottom: number, paint: (ctx: Ctx) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width * FINE;
  canvas.height = (bottom - top) * FINE;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.setTransform(FINE, 0, 0, FINE, -SHORE * FINE, -top * FINE);
    paint(ctx);
  }
  return canvas;
}

function paintShore(ctx: Ctx, land: HTMLCanvasElement) {
  const sea = ctx.createLinearGradient(0, 0, 0, DEPTH);
  sea.addColorStop(0, "#0c1030");
  sea.addColorStop(0.13, "#19264b");
  sea.addColorStop(1, "#070c20");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = DEEP_SOIL;
  ctx.fillRect(SHORE, 0, STRIP_WIDTH, SEABED_BASE);
  for (let x = SHORE; x < SHORE + STRIP_WIDTH; x++) {
    const bed = bedDepthAt(x);
    const crop = (bed - SHORE_TOP) * FINE;
    if (bed > 0) {
      ctx.fillStyle = sea;
      ctx.fillRect(x, 0, 1, bed);
    }
    ctx.drawImage(land, (x % GROUND_WIDTH) * FINE, crop, FINE, land.height - crop, x, bed, 1, SEABED_BASE - bed);

    const beachMix = Math.min(1, (x - SHORE) / 12);
    const waterFade = 1 - Math.max(0, bed - WATER) / (DEPTH - WATER);
    ctx.globalAlpha = beachMix * waterFade;
    ctx.fillStyle = "#534336";
    ctx.fillRect(x, bed, 1, 4);
    ctx.fillStyle = "#756351";
    ctx.fillRect(x, bed, 1, 1);
    ctx.globalAlpha = 1;
  }
}

function paintWaterTint(ctx: Ctx) {
  ctx.fillStyle = "rgba(16, 32, 78, 0.5)";
  const top = WATER + 1;
  for (let x = SHORE; x < SHORE + STRIP_WIDTH; x++) {
    const bed = bedDepthAt(x);
    if (bed > top) ctx.fillRect(x, top, 1, bed - top);
  }
}

function paintDock(ctx: Ctx) {
  for (let x = DOCK.from; x <= DOCK.to; x += 40) {
    const bed = bedDepthAt(x);
    if (bed <= 2) continue;
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(x, 2, 4, bed - 2);
    ctx.fillStyle = "#2a1e14";
    ctx.fillRect(x + 3, 2, 1, bed - 2);
    ctx.fillStyle = "#2f4a2a";
    ctx.fillRect(x, WATER - 1, 4, 3);
  }
  for (let x = DOCK.from; x < DOCK.to; x++) {
    ctx.fillStyle = "#8a6a44";
    ctx.fillRect(x, 0, 1, 1);
    ctx.fillStyle = x % 9 === 0 ? "#2a1e14" : "#5a3e26";
    ctx.fillRect(x, 1, 1, 3);
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(x, 4, 1, 1);
  }

  const captain = CAMP.ship * T;
  for (const x of [DOCK.from + 2, captain - 60, captain + 120, captain + 240]) {
    ctx.fillStyle = "#2a2230";
    ctx.fillRect(x, -4, 5, 4);
    ctx.fillStyle = "#4a4458";
    ctx.fillRect(x, -5, 5, 1);
  }
  for (const [x, y, width] of [
    [captain - 28, -10, 10],
    [captain - 24, -19, 9],
  ]) {
    ctx.fillStyle = "#5a3e26";
    ctx.fillRect(x, y, width, width);
    ctx.fillStyle = "#3a2a1c";
    ctx.fillRect(x, y, width, 1);
    ctx.fillRect(x, y, 1, width);
    ctx.fillRect(x + width - 1, y, 1, width);
    pixelLine(ctx, x, y + width - 1, x + width - 1, y);
  }
  ctx.fillStyle = "#4a3020";
  ctx.fillRect(captain - 40, -9, 8, 9);
  ctx.fillStyle = "#2a1e14";
  ctx.fillRect(captain - 40, -7, 8, 1);
  ctx.fillRect(captain - 40, -3, 8, 1);
  ctx.fillStyle = "#3a2a1c";
  ctx.fillRect(DOCK_LAMP, -30, 2, 30);
  ctx.fillRect(DOCK_LAMP, -30, 6, 1);
}

function drawStrip(ctx: Ctx, image: HTMLCanvasElement, left: number, y: number, viewWidth: number) {
  const height = image.height / FINE;
  ctx.drawImage(image, left, y, STRIP_WIDTH, height);
  // Repeat only the deep-water section beyond the dock.
  for (let x = left + STRIP_WIDTH; x < viewWidth; x += OPEN_SEA_TILE) {
    const sourceWidth = OPEN_SEA_TILE * FINE;
    ctx.drawImage(image, image.width - sourceWidth, 0, sourceWidth, image.height, x, y, OPEN_SEA_TILE, height);
  }
}

let shore: HTMLCanvasElement | undefined;
let shoreGround: HTMLCanvasElement | undefined;
let waterTint: HTMLCanvasElement | undefined;
let dock: HTMLCanvasElement | undefined;

export function drawHarborShore(
  ctx: Ctx,
  left: number,
  gy: number,
  width: number,
  height: number,
  tile: HTMLCanvasElement,
) {
  if (left >= width) return;
  if (!shore || shoreGround !== tile) {
    shoreGround = tile;
    shore = paintLayer(STRIP_WIDTH, SHORE_TOP, SEABED_BASE, (layer) => paintShore(layer, tile));
  }
  drawStrip(ctx, shore, left, gy + SHORE_TOP, width);
  const bottom = gy + SEABED_BASE;
  if (bottom < height) {
    ctx.fillStyle = DEEP_SOIL;
    ctx.fillRect(Math.max(0, left), bottom, width - Math.max(0, left), height - bottom);
  }
}

export function drawHarborWater(ctx: Ctx, left: number, gy: number, width: number, now: number) {
  waterTint ??= paintLayer(STRIP_WIDTH, WATER + 1, DEPTH, paintWaterTint);
  const surface = gy + WATER;
  drawStrip(ctx, waterTint, left, surface + 1, width);

  const shimmer = Math.floor(now / 700);
  const phase = now / 600;
  let start = Math.max(0, left);
  let row = surface;
  let color: string | undefined;
  const finishRun = (end: number) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(start, row, end - start, 1);
  };

  for (let x = Math.max(0, left); x < width; x++) {
    const worldX = SHORE + x - left;
    const depth = bedDepthAt(worldX) - WATER;
    if (depth <= 0) continue;
    const nextColor = depth < 4 || hash(Math.floor(worldX / 3), shimmer) < 0.1 ? "#c8d0f0" : "#4a5a9a";
    const nextRow = surface + Math.round(Math.sin(worldX / 9 + phase));
    if (nextColor === color && nextRow === row) continue;
    finishRun(x);
    start = x;
    row = nextRow;
    color = nextColor;
  }
  finishRun(width);
}

export function drawHarborDock(ctx: Ctx, left: number, gy: number, now: number) {
  const width = DOCK.to - SHORE;
  if (left + width <= 0) return;
  dock ??= paintLayer(width, DOCK_TOP, DEPTH + 2, paintDock);
  ctx.drawImage(dock, left, gy + DOCK_TOP, width, dock.height / FINE);
  ctx.fillStyle = Math.floor(now / 160) % 9 ? "#ffd77a" : "#ffb347";
  ctx.fillRect(left + DOCK_LAMP - SHORE + 4, gy - 28, 3, 4);
}
