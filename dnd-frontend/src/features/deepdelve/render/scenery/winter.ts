import { hash } from "@features/deepdelve/render/scenery/layout";
import type { Ctx } from "@features/deepdelve/render/scenery/layout";

const CHRISTMAS_STAR = [
  "......g......",
  ".....gwg.....",
  ".....gwg.....",
  "gggggwwwggggg",
  ".gwwwwwwwwwg.",
  "..gwwwwwwwg..",
  "...gwwwwwg...",
  "...gwwgwwg...",
  "..gwg...gwg..",
  "..gg.....gg..",
  "..g.......g..",
];

export function christmasTree(ctx: Ctx, x: number, gy: number, VW: number) {
  if (x < -28 || x > VW + 28) return;
  ctx.fillStyle = "#795044";
  ctx.fillRect(x - 2, gy - 11, 5, 11);
  for (const [top, width] of [
    [43, 21],
    [34, 31],
    [24, 43],
  ] as const) {
    for (let row = 0; row < 17; row++) {
      const half = Math.floor((row * width) / 32);
      ctx.fillStyle = row < 3 ? "#ebf5ff" : row > 13 ? "#183b33" : "#2f6d54";
      ctx.fillRect(x - half, gy - top + row, half * 2 + 1, 1);
      if (row > 4 && row < 13) {
        ctx.fillStyle = "#9bb9bb";
        ctx.fillRect(x - half, gy - top + row, 2, 1);
      }
    }
  }
  for (const [dx, dy, color] of [
    [-5, -31, "#f5c377"],
    [4, -26, "#df7464"],
    [-9, -22, "#df7464"],
    [8, -18, "#f5c377"],
    [-14, -12, "#d4e5ff"],
    [3, -12, "#f5c377"],
    [14, -10, "#df7464"],
  ] as const) {
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, gy + dy, 2, 2);
  }
  for (const [dy, row] of CHRISTMAS_STAR.entries()) {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === ".") continue;
      ctx.fillStyle = row[dx] === "w" ? "#fff3c6" : "#e4ae52";
      ctx.fillRect(x + dx - 6, gy + dy - 54, 1, 1);
    }
  }
  for (const [dx, width, height, paper] of [
    [-16, 10, 7, "#b94d4c"],
    [7, 11, 9, "#3d769e"],
  ] as const) {
    ctx.fillStyle = paper;
    ctx.fillRect(x + dx, gy - height - 1, width, height);
    ctx.fillStyle = "#e9c989";
    ctx.fillRect(x + dx + 4, gy - height - 1, 2, height);
    ctx.fillRect(x + dx, gy - height + 1, width, 1);
  }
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
