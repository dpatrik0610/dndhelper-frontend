import cliffUrl from "@features/deepdelve/assets/environment/saltbell/slate-cliff.webp";
import { ARCH, type Ctx, LIFT_X, ridge } from "@features/deepdelve/render/scenery/layout";
import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";

const LEFT = -300;
const WIDTH = 480;
const HEIGHT = 128;
const ARCH_X = LIFT_X - LEFT;
const ARCH_BASE = HEIGHT - ARCH.rise;
const LAMP_X = LIFT_X - ARCH.half + 5;
const getCliff = rasterTexture(cliffUrl);

let backdrop: HTMLCanvasElement | undefined;
let backdropTexture: HTMLImageElement | undefined;

function cliffTop(x: number) {
  if (x > 178) return HEIGHT;
  const rise = x < 60 ? Math.min(118, 98 + (60 - x) * 0.12) : 98 * (1 - ((x - 60) / 118) ** 1.7);
  return Math.round(HEIGHT - rise + ridge(x, 5));
}

function paintCliff(ctx: Ctx, texture: HTMLImageElement | undefined) {
  const face = new Path2D();
  const rim = new Path2D();
  const moss = new Path2D();
  for (let x = 0; x < WIDTH; x++) {
    const worldX = x + LEFT;
    const top = cliffTop(worldX);
    if (top >= HEIGHT) continue;
    face.rect(x, top, 1, HEIGHT - top);
    rim.rect(x, top, 1, Math.min(2, HEIGHT - top));
    if ((worldX * 5) % 7 < 2) moss.rect(x, top - 1, 1, 1 + ((worldX * 3) % 2));
  }

  if (texture) {
    ctx.save();
    ctx.clip(face);
    ctx.drawImage(texture, 0, 0, WIDTH, HEIGHT);
    ctx.restore();
  } else {
    ctx.fillStyle = "#2b2238";
    ctx.fill(face);
  }
  ctx.fillStyle = "#4a4062";
  ctx.fill(rim);
  ctx.fillStyle = "#2f4a2a";
  ctx.fill(moss);
}

function paintArch(ctx: Ctx) {
  const opening = new Path2D();
  const curve = ARCH.top - ARCH.rise;
  for (let dx = -ARCH.half; dx <= ARCH.half; dx++) {
    const top = Math.ceil(ARCH_BASE - curve * Math.sqrt(1 - (dx / ARCH.half) ** 2));
    opening.rect(ARCH_X + dx, top, 1, HEIGHT - top);
  }
  ctx.fillStyle = "#050308";
  ctx.fill(opening);

  for (let i = 0; i <= 16; i++) {
    const angle = (i / 16) * Math.PI;
    const x = Math.round(ARCH_X - Math.cos(angle) * (ARCH.half + 2));
    const y = Math.round(ARCH_BASE - Math.sin(angle) * (curve + 2));
    ctx.fillStyle = i % 2 ? "#5a5070" : "#4a4060";
    ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = "#1a1424";
    ctx.fillRect(x - 2, y + 1, 4, 1);
  }

  for (const side of [-1, 1]) {
    const x = ARCH_X + side * (ARCH.half - 1) - (side > 0 ? 3 : 0);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(x, ARCH_BASE, 4, ARCH.rise);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(x + (side > 0 ? 0 : 1), ARCH_BASE, 2, ARCH.rise);
  }
  ctx.fillStyle = "#3a2a1a";
  ctx.fillRect(LAMP_X - LEFT, ARCH_BASE - 1, 1, 5);
}

export function drawCliff(ctx: Ctx, now: number, ox: number, groundY: number, viewWidth: number) {
  const left = LEFT + ox;
  if (left >= viewWidth || left + WIDTH <= 0) return;

  const texture = getCliff();
  if (!backdrop || backdropTexture !== texture) {
    const canvas = backdrop ?? document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const paint = canvas.getContext("2d");
    if (!paint) return;
    paint.imageSmoothingEnabled = false;
    paintCliff(paint, texture);
    paintArch(paint);
    backdrop = canvas;
    backdropTexture = texture;
  }

  ctx.drawImage(backdrop, left, groundY - HEIGHT);
  ctx.fillStyle = Math.floor(now / 140) % 7 ? "#ffd77a" : "#ffb347";
  ctx.fillRect(LAMP_X + ox - 1, groundY - ARCH.rise + 4, 3, 3);
}
