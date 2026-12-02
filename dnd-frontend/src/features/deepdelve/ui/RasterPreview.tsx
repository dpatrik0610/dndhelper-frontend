import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";

export function RasterPreview({ art, label, scale = 2 }: { art: RasterSprite; label?: string; scale?: number }) {
  const width = Math.round(art.width * scale);
  const height = Math.round(art.height * scale);
  if (art.atlas) {
    const { column, row, columns, rows } = art.atlas;
    return (
      <span
        role="img"
        aria-label={label}
        aria-hidden={label ? undefined : true}
        style={{
          display: "inline-block",
          flexShrink: 0,
          width,
          maxWidth: "100%",
          aspectRatio: `${width} / ${height}`,
          imageRendering: "pixelated",
          backgroundImage: `url("${art.url}")`,
          backgroundRepeat: "no-repeat",
          backgroundSize: `${columns * 100}% ${rows * 100}%`,
          backgroundPosition: `${(column * 100) / Math.max(1, columns - 1)}% ${(row * 100) / Math.max(1, rows - 1)}%`,
        }}
      />
    );
  }
  return (
    <img
      src={art.url}
      alt={label ?? ""}
      width={width}
      height={height}
      decoding="async"
      style={{ maxWidth: "100%", flexShrink: 0, height: "auto", imageRendering: "pixelated" }}
    />
  );
}
