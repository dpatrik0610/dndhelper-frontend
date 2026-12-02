import type { MaterialArt } from "@features/deepdelve/art/rasterSprite";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { Sprite } from "@features/deepdelve/ui/Sprite";

export function MaterialSprite({ art, scale = 1, label }: { art: MaterialArt; scale?: number; label?: string }) {
  return Array.isArray(art) ? <Sprite grid={art} scale={scale} label={label} />
    : <RasterPreview art={art} scale={scale} label={label} />;
}
