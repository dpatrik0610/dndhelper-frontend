import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";

export function RasterPreview({ art, label, scale = 2 }: { art: RasterSprite; label?: string; scale?: number }) {
  return (
    <img
      src={art.url}
      alt={label ?? ""}
      width={Math.round(art.width * scale)}
      height={Math.round(art.height * scale)}
      decoding="async"
      style={{ maxWidth: "100%", flexShrink: 0, height: "auto", imageRendering: "pixelated" }}
    />
  );
}
