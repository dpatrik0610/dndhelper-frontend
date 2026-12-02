import treeUrl from "@features/deepdelve/assets/environment/saltbell/winter/christmas-tree.webp";
import { drawRasterSprite } from "@features/deepdelve/render/rasterSprites";
import { hash, type Ctx } from "@features/deepdelve/render/scenery/layout";
import { FINE } from "@features/deepdelve/render/sprites";

const TREE = { url: treeUrl, width: 56, height: 62 };
const LIGHTS = [
  [27.5, 4],
  [31.5, 17.5],
  [20.5, 23.5],
  [35.5, 27.5],
  [30, 31.5],
  [17.5, 34],
  [14.5, 43],
  [32.5, 44.5],
  [38, 42],
] as const;

export function drawChristmasTree(ctx: Ctx, x: number, ground: number, viewWidth: number, now: number) {
  const left = Math.round(x - TREE.width / 2);
  const top = Math.round(ground - TREE.height);
  if (!drawRasterSprite(ctx, TREE, left, top, viewWidth)) return top;

  ctx.save();
  ctx.fillStyle = "#ffedb4";
  for (const [index, [dx, dy]] of LIGHTS.entries()) {
    const pulse = (1 + Math.cos(now / 420 + index * 1.9)) / 2;
    ctx.globalAlpha = 0.12 + pulse * pulse * 0.73;
    ctx.fillRect(left + dx, top + dy, 1 / FINE, 1 / FINE);
  }
  ctx.restore();
  return top;
}

export function snowfall(
  ctx: Pick<Ctx, "fillRect" | "fillStyle" | "globalAlpha">,
  now: number,
  ox: number,
  gy: number,
  VW: number,
  VH: number,
  calm: boolean,
) {
  if (gy < 1 || VH < 1) return;
  const time = calm ? 0 : now;
  const span = VW + 12;
  const count = Math.min(240, Math.ceil((VW * VH) / (calm ? 2400 : 1100)));
  ctx.fillStyle = "#edf6ff";
  for (let i = 0; i < count; i++) {
    const layer = hash(i, 101);
    const drift =
      hash(i, 102) * span + ox * (0.25 + layer * 0.6) + time * (0.004 + layer * 0.01) + 3 * Math.sin(time / 740 + i);
    const x = Math.floor(((drift % span) + span) % span) - 6;
    const y = Math.floor((hash(i, 103) * VH + time * (0.014 + layer * 0.026)) % VH);
    if (y >= gy) continue;
    const size = layer > 0.84 ? 2 : 1;
    ctx.globalAlpha = 0.42 + layer * 0.53;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
}
