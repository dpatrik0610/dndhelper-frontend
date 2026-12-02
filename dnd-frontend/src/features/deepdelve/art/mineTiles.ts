import { type Grid } from "@features/deepdelve/art/pixel";
import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";
import { ORE_ART, oreTile } from "@features/deepdelve/art/terrain";

const mineralUrls = import.meta.glob<string>("../assets/mine/minerals/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});
const mineUrls = import.meta.glob<string>("../assets/mine/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

export type MaterialArt = Grid | RasterSprite;

export const mineTextureUrl = (name: string) => mineUrls[`../assets/mine/${name}.webp`];

function mineralArt(name: string): RasterSprite | undefined {
  const url = mineralUrls[`../assets/mine/minerals/${name}.webp`];
  return url ? { url, width: 16, height: 16 } : undefined;
}

export const DIAMOND_ART = mineralArt("diamond");
export const ORE_SPRITES = ORE_ART.map(({ name }) => mineralArt(name.toLowerCase().replaceAll(" ", "-")));

const fallbackIcons = new Map<number, Grid>();

export function oreIcon(index: number): MaterialArt {
  const ore = ORE_ART[index] ? index : 0;
  const art = ORE_SPRITES[ore];
  if (art) return art;
  let grid = fallbackIcons.get(ore);
  if (!grid) {
    grid = oreTile(ore, Math.floor(ore / 2) + 1);
    fallbackIcons.set(ore, grid);
  }
  return grid;
}
