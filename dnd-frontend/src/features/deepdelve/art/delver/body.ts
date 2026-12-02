import delverUrl from "@features/deepdelve/assets/characters/delver.webp";
import type { GearAtlas } from "@features/deepdelve/art/delver/gearAtlas";
import { fullSet } from "@features/deepdelve/art/gear";
import { hex } from "@features/deepdelve/art/pixel";
import { SETS, type GearSlot, type Tiers } from "@features/deepdelve/domain/gear";
import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";
import { FINE, spriteCanvas } from "@features/deepdelve/render/sprites";

export const delverBody = rasterTexture(delverUrl);
export const DELVER_TOOL_HAND = { x: 14.25, y: 13.75 };

export interface DelverParts {
  body: HTMLCanvasElement;
  blink: HTMLCanvasElement;
  left: HTMLCanvasElement;
  right: HTMLCanvasElement;
  sleep: HTMLCanvasElement;
  hand?: HTMLCanvasElement;
}

const SPRITE_WIDTH = 30 * FINE;
const SPRITE_HEIGHT = 20 * FINE;
const BODY_WIDTH = 16 * FINE;
const BODY_HEIGHT = 17 * FINE;
const FRONT_HAND = [13 * FINE, 12.5 * FINE, 3 * FINE, 3.5 * FINE] as const;
const EYELIDS = [[17, 10], [21, 10]] as const;

function copySprite(source: HTMLCanvasElement) {
  const sprite = spriteCanvas(SPRITE_WIDTH, SPRITE_HEIGHT);
  sprite.getContext("2d")?.drawImage(source, 0, 0);
  return sprite;
}

function coatColor(ctx: CanvasRenderingContext2D, color: string) {
  const coat = ctx.getImageData(0, 0, BODY_WIDTH, BODY_HEIGHT);
  const { data } = coat;
  const [red, green, blue] = hex(color);
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (!data[i + 3] || b <= r + 12 || g <= r + 7) continue;
    data[i] = r * 0.46 + red * 0.54;
    data[i + 1] = g * 0.46 + green * 0.54;
    data[i + 2] = b * 0.46 + blue * 0.54;
  }
  ctx.putImageData(coat, 0, 0);
}

type WornPiece = readonly [slot: GearSlot, centerX: number, bottomY: number, width: number, height: number];

const CHARM_PENDANT = { x: 8, y: 15, width: 21, height: 15 };

const ACCESSORIES: readonly WornPiece[] = [
  ["satchel", 10.5, 15.75, 4.5, 4.25],
  ["charm", 9, 12.25, 3.75, 2.75],
  ["helm", 9.25, 5, 9, 5],
];

function equip(ctx: CanvasRenderingContext2D, gear: GearAtlas, tiers: Tiers, piece: WornPiece) {
  const [slot, centerX, bottomY, width, height] = piece;
  const { image, bounds } = gear.sprite(slot, tiers[slot]);
  if (!bounds) return;
  const source = slot === "charm" ? CHARM_PENDANT : bounds;
  const scale = Math.min((width * FINE) / source.width, (height * FINE) / source.height);
  const w = Math.round(source.width * scale);
  const h = Math.round(source.height * scale);
  const left = Math.round(centerX * FINE - w / 2);
  const top = Math.round(bottomY * FINE) - h;
  ctx.drawImage(image, source.x, source.y, source.width, source.height, left, top, w, h);
}

export function redrawDelver(base: HTMLImageElement, gear: GearAtlas, tiers: Tiers): DelverParts | undefined {
  const body = spriteCanvas(SPRITE_WIDTH, SPRITE_HEIGHT);
  const left = spriteCanvas(SPRITE_WIDTH, SPRITE_HEIGHT);
  const right = spriteCanvas(SPRITE_WIDTH, SPRITE_HEIGHT);
  const hand = spriteCanvas(SPRITE_WIDTH, SPRITE_HEIGHT);
  const ctx = body.getContext("2d", { willReadFrequently: true });
  const leftCtx = left.getContext("2d");
  const rightCtx = right.getContext("2d");
  const handCtx = hand.getContext("2d");
  if (!ctx || !leftCtx || !rightCtx || !handCtx) return undefined;

  ctx.drawImage(base, 0, 0, BODY_WIDTH, BODY_HEIGHT, 0, 0, BODY_WIDTH, BODY_HEIGHT);
  const set = fullSet(tiers);
  if (set) coatColor(ctx, SETS[set].base);
  handCtx.drawImage(body, ...FRONT_HAND, ...FRONT_HAND);
  ctx.clearRect(...FRONT_HAND);
  for (const piece of ACCESSORIES) equip(ctx, gear, tiers, piece);
  equip(leftCtx, gear, tiers, ["boots", 5.75, 20, 6, 4]);
  equip(rightCtx, gear, tiers, ["boots", 12, 20, 6, 4]);

  const blink = copySprite(body);
  const blinkCtx = blink.getContext("2d");
  for (const [x, y] of EYELIDS) blinkCtx?.drawImage(body, x, y + 1, 2, 1, x, y, 2, 1);
  const sleep = copySprite(blink);
  const sleepCtx = sleep.getContext("2d");
  sleepCtx?.drawImage(left, 0, 0);
  sleepCtx?.drawImage(right, 0, 0);
  sleepCtx?.drawImage(hand, 0, 0);
  return { body, blink, left, right, sleep, hand };
}
