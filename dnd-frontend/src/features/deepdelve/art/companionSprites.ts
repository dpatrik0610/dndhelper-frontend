import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";

const urls = import.meta.glob<string>("../assets/companions/*.webp", { eager: true, import: "default", query: "?url" });

export const companionStrip = (key: string) => urls[`../assets/companions/${key}.webp`];

export function companionIcon(key: string): RasterSprite | undefined {
  const url = urls[`../assets/companions/${key}-icon.webp`];
  return url ? { url, width: key === "fox" ? 22 : key === "dragon" ? 18 : 16, height: 16 } : undefined;
}
