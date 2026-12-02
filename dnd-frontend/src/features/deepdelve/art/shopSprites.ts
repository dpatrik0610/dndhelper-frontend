import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";

const urls = import.meta.glob<string>("../assets/items/*.webp", { eager: true, import: "default", query: "?url" });
const SHOP_SIZES: Partial<Record<string, number>> = {
  potion: 9, greater: 10, firebolt: 9, fireball: 9, revive: 9, recall: 9,
  chart: 10, oil: 9, "magma-core": 12, "bomb-pouch": 16, shield: 12, regen: 12, glow: 12,
};

export function shopIcon(key: string): RasterSprite | undefined {
  const url = urls[`../assets/items/${key}.webp`];
  const size = SHOP_SIZES[key] ?? 16;
  return url ? { url, width: size, height: size } : undefined;
}
