import { redrawDelver, type DelverParts } from "@features/deepdelve/art/delver/body";
import { GearAtlas, gearUrl } from "@features/deepdelve/art/delver/gearAtlas";
import delverUrl from "@features/deepdelve/assets/characters/delver.webp";
import type { Tiers } from "@features/deepdelve/domain/gear";
import { FINE, spriteCanvas } from "@features/deepdelve/render/sprites";

const tints = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
let loading: Promise<DelverSprites> | undefined;

function createDelverSprites(base: HTMLImageElement, gear: GearAtlas) {
  const partsCache = new Map<string, DelverParts>();
  return (tiers: Tiers) => {
    const key = JSON.stringify(tiers);
    let parts = partsCache.get(key);
    if (!parts) {
      parts = redrawDelver(base, gear, tiers);
      partsCache.set(key, parts);
    }
    return { parts, pick: gear.sprite("pickaxe", tiers.pickaxe).image };
  };
}

export type DelverSprites = ReturnType<typeof createDelverSprites>;

async function decodeSprite(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export function preloadDelverSprites() {
  loading ??= Promise.all([decodeSprite(delverUrl), decodeSprite(gearUrl)])
    .then(([base, gear]) => createDelverSprites(base, new GearAtlas(gear)))
    .catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  return loading;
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
