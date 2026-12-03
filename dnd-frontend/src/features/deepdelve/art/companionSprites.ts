import { MOSS_GUARDIAN_KEY } from "@features/deepdelve/art/pets";
import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";

const urls = import.meta.glob<string>("../assets/companions/*.webp", { eager: true, import: "default", query: "?url" });

const spriteName = (key: string) => (key === MOSS_GUARDIAN_KEY ? "moss-guardian" : key);

export const companionStrip = (key: string) => urls[`../assets/companions/${spriteName(key)}.webp`];

export function companionIcon(key: string): RasterSprite | undefined {
  const url = urls[`../assets/companions/${spriteName(key)}-icon.webp`];
  return url ? { url, width: key === "fox" ? 22 : key === "dragon" ? 18 : 16, height: 16 } : undefined;
}
