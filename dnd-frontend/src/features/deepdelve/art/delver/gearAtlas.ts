import gearUrl from "@features/deepdelve/assets/equipment/tier-atlas.webp";
import { item } from "@features/deepdelve/art/gear";
import type { Grid } from "@features/deepdelve/art/pixel";
import { GEAR_SLOTS, type GearSlot } from "@features/deepdelve/domain/gear";
import { FINE, spriteCanvas } from "@features/deepdelve/render/sprites";

const GEAR_CELL = 16;
const NATIVE_CELL = GEAR_CELL * FINE;

function readGrid(image: HTMLCanvasElement): Grid {
  const tile = spriteCanvas(GEAR_CELL, GEAR_CELL);
  const ctx = tile.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, GEAR_CELL, GEAR_CELL);
  const bytes = ctx.getImageData(0, 0, GEAR_CELL, GEAR_CELL).data;
  return Array.from({ length: GEAR_CELL }, (_, row) =>
    Array.from({ length: GEAR_CELL }, (_, col) => {
      const i = (row * GEAR_CELL + col) * 4;
      if (bytes[i + 3] < 96) return null;
      const rgb = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      return `#${rgb.toString(16).padStart(6, "0")}`;
    }),
  );
}

function cellIndex(slot: GearSlot, tier: number) {
  const row = Math.max(0, Math.min(11, Math.trunc(tier) || 0));
  return row * GEAR_SLOTS.length + GEAR_SLOTS.indexOf(row > 10 ? "satchel" : slot);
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
  private readonly icons = new Map<number, Grid>();
  private readonly sprites = new Map<number, GearSprite>();

  constructor(private readonly image: HTMLImageElement) {}

  readonly sprite = (slot: GearSlot, tier: number): GearSprite => {
    const key = cellIndex(slot, tier);
    const cached = this.sprites.get(key);
    if (cached) return cached;
    const image = spriteCanvas(NATIVE_CELL, NATIVE_CELL);
    const ctx = image.getContext("2d", { willReadFrequently: true });
    const x = (key % GEAR_SLOTS.length) * NATIVE_CELL;
    const y = Math.floor(key / GEAR_SLOTS.length) * NATIVE_CELL;
    ctx?.drawImage(this.image, x, y, NATIVE_CELL, NATIVE_CELL, 0, 0, NATIVE_CELL, NATIVE_CELL);
    const sprite = { image, bounds: ctx ? spriteBounds(ctx) : undefined };
    this.sprites.set(key, sprite);
    return sprite;
  };

  readonly item = (slot: GearSlot, tier: number): Grid => {
    const key = cellIndex(slot, tier);
    let grid = this.icons.get(key);
    if (!grid) {
      const { image, bounds } = this.sprite(slot, tier);
      if (!bounds) return item(slot, tier);
      grid = readGrid(image);
      if (!grid.length) return item(slot, tier);
      this.icons.set(key, grid);
    }
    return grid;
  };
}

let atlas: GearAtlas | undefined;
let requested = false;
const listeners = new Set<() => void>();

export function loadGearAtlas() {
  if (!requested) {
    requested = true;
    const image = new Image();
    image.src = gearUrl;
    void image.decode().then(
      () => {
        atlas = new GearAtlas(image);
        listeners.forEach((listen) => listen());
      },
      () => {},
    );
  }
  return atlas;
}

export const gearAtlas = () => atlas;

export function watchGearAtlas(listen: () => void) {
  listeners.add(listen);
  loadGearAtlas();
  return () => listeners.delete(listen);
}
