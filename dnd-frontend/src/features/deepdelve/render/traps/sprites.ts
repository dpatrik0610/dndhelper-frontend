import type { TrapKey } from "@features/deepdelve/engine/traps";
import { drawStripFrame, loadFrameStrip } from "@features/deepdelve/render/frameStrip";
import type { TrapPose } from "@features/deepdelve/render/traps/poses";

const urls = import.meta.glob<string>("../../assets/mine/traps/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});
const textures = new Map<TrapKey, NonNullable<ReturnType<typeof loadFrameStrip>>>();

export function drawTrapSprite(
  ctx: CanvasRenderingContext2D,
  key: TrapKey,
  pose: TrapPose,
  center: number,
  floor: number,
  width: number,
  height: number,
) {
  let texture = textures.get(key);
  if (!texture) {
    texture = loadFrameStrip(urls[`../../assets/mine/traps/${key}.webp`]);
    if (!texture) return false;
    textures.set(key, texture);
  }
  return drawStripFrame(ctx, texture(), pose, Math.round(center - width / 2), Math.round(floor - height), width, height);
}
