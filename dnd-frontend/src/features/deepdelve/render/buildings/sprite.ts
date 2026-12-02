import type { BuildingPoint, BuildingSprite } from "@features/deepdelve/art/buildings/sprites";
import { glow } from "@features/deepdelve/render/effects";
export function buildingLight(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  art: BuildingSprite,
  anchorX: number,
  groundY: number,
  [dx, dy]: BuildingPoint,
  radius: number,
  color: readonly number[],
  alpha: number,
) {
  const x = anchorX - art.anchor + dx;
  if (x + radius > 0 && x - radius < viewWidth) glow(ctx, x, groundY - art.height + dy, radius, color, alpha);
}
