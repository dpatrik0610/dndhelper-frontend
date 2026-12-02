import { delverBody, redrawDelver, type DelverParts } from "@features/deepdelve/art/delver/body";
import { loadGearAtlas } from "@features/deepdelve/art/delver/gearAtlas";
import { dwarfParts, item, sleeper } from "@features/deepdelve/art/gear";
import { type Grid, upscale } from "@features/deepdelve/art/pixel";
import type { Tiers } from "@features/deepdelve/domain/gear";
import { FINE, spriteCanvas, toCanvas } from "@features/deepdelve/render/sprites";

const ATLAS_PICK = { gripX: 4.5, gripY: 11.5, headX: 10.5, headY: 4.5 };
const FALLBACK_PICK = { gripX: 3, gripY: 12, headX: 9, headY: 3 };

const partsCache = new Map<string, DelverParts>();
const picks = new Map<number, HTMLCanvasElement>();
const tints = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

const fineCanvas = (grid: Grid) => toCanvas(upscale(grid, FINE));

function fallbackParts(tiers: Tiers): DelverParts {
  const { body, blink, left, right } = dwarfParts(tiers);
  return {
    body: fineCanvas(body),
    blink: fineCanvas(blink),
    left: fineCanvas(left),
    right: fineCanvas(right),
    sleep: fineCanvas(sleeper(tiers)),
  };
}

export function delverSprites(tiers: Tiers) {
  const base = delverBody();
  const gear = loadGearAtlas();
  const key = `${base && gear ? "r" : "l"}${JSON.stringify(tiers)}`;
  let parts = partsCache.get(key);
  if (!parts) {
    parts = (base && gear ? redrawDelver(base, gear, tiers) : undefined) ?? fallbackParts(tiers);
    partsCache.set(key, parts);
  }
  const pickTier = tiers.pickaxe;
  const pick = gear?.sprite("pickaxe", pickTier);
  if (pick?.bounds) return { parts, pick: pick.image, pickAnchors: ATLAS_PICK };
  let fallback = picks.get(pickTier);
  if (!fallback) {
    fallback = fineCanvas(item("pickaxe", pickTier));
    picks.set(pickTier, fallback);
  }
  return { parts, pick: fallback, pickAnchors: FALLBACK_PICK };
}

export function tintDelverSprite(image: HTMLCanvasElement, color: string, strength = 1) {
  let colors = tints.get(image);
  if (!colors) {
    colors = new Map();
    tints.set(image, colors);
  }
  const key = `${color}:${strength}`;
  let tinted = colors.get(key);
  if (!tinted) {
    tinted = spriteCanvas(image.width, image.height);
    const ctx = tinted.getContext("2d");
    if (!ctx) return image;
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = strength;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, image.width, image.height);
    colors.set(key, tinted);
  }
  return tinted;
}

export function drawDelverSprite(
  ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, flip = false, alpha = 1,
) {
  const width = image.width / FINE;
  const height = image.height / FINE;
  const left = Math.round(x * FINE) / FINE;
  const top = Math.round(y * FINE) / FINE;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(left + (flip ? width : 0), top);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(image, 0, 0, width, height);
  ctx.restore();
}
