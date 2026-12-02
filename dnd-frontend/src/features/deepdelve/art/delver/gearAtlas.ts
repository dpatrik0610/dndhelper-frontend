import gearUrl from "@features/deepdelve/assets/equipment/tier-atlas.webp";
import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";
import { GEAR_SLOTS, type GearSlot } from "@features/deepdelve/domain/gear";
import { HOLDING_TIER } from "@features/deepdelve/domain/progression";
import { FINE, spriteCanvas } from "@features/deepdelve/render/sprites";

export { gearUrl };

const GEAR_CELL = 16;
const NATIVE_CELL = GEAR_CELL * FINE;
const COLUMNS = GEAR_SLOTS.length;
const ROWS = HOLDING_TIER + 1;

function gearCell(slot: GearSlot, tier: number) {
  const row = Math.max(0, Math.min(HOLDING_TIER, Math.trunc(tier) || 0));
  const column = GEAR_SLOTS.indexOf(row === HOLDING_TIER ? "satchel" : slot);
  return { column, row };
}

export function gearIcon(slot: GearSlot, tier: number): RasterSprite {
  return {
    url: gearUrl,
    width: GEAR_CELL,
    height: GEAR_CELL,
    atlas: { ...gearCell(slot, tier), columns: COLUMNS, rows: ROWS },
  };
}

type GearSprite = { image: HTMLCanvasElement; bounds?: { x: number; y: number; width: number; height: number } };

function spriteBounds(ctx: CanvasRenderingContext2D) {
  const { data } = ctx.getImageData(0, 0, NATIVE_CELL, NATIVE_CELL);
  let left = NATIVE_CELL;
  let top = NATIVE_CELL;
  let right = -1;
  let bottom = -1;
  for (let i = 0; i < NATIVE_CELL ** 2; i++) {
    if (data[i * 4 + 3] < 48) continue;
    const x = i % NATIVE_CELL;
    const y = Math.floor(i / NATIVE_CELL);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  if (right < left) return undefined;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

export class GearAtlas {
  private readonly sprites = new Map<number, GearSprite>();

  constructor(private readonly image: HTMLImageElement) {}

  readonly sprite = (slot: GearSlot, tier: number): GearSprite => {
    const { column, row } = gearCell(slot, tier);
    const key = row * COLUMNS + column;
    const cached = this.sprites.get(key);
    if (cached) return cached;
    const image = spriteCanvas(NATIVE_CELL, NATIVE_CELL);
    const ctx = image.getContext("2d", { willReadFrequently: true });
    const x = column * NATIVE_CELL;
    const y = row * NATIVE_CELL;
    ctx?.drawImage(this.image, x, y, NATIVE_CELL, NATIVE_CELL, 0, 0, NATIVE_CELL, NATIVE_CELL);
    const sprite = { image, bounds: ctx ? spriteBounds(ctx) : undefined };
    this.sprites.set(key, sprite);
    return sprite;
  };
}
