import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";

const urls = import.meta.glob<string>("../assets/effects/*.webp", { eager: true, import: "default", query: "?url" });

export const effectUrl = (name: string) => urls[`../assets/effects/${name}.webp`];

type Supply = "torch" | "holy-torch" | "bomb";

function supplyIcon(name: Supply, width: number, height: number): RasterSprite | undefined {
  const url = effectUrl(`${name}-icon`);
  return url ? { url, width, height } : undefined;
}

export const TORCH_ICON = supplyIcon("torch", 6, 12);
export const HOLY_TORCH_ICON = supplyIcon("holy-torch", 6, 12);
export const BOMB_ICON = supplyIcon("bomb", 10, 10);
