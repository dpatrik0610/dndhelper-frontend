import { DIAMOND_GRID } from "@features/deepdelve/art/materials";
import { type Grid, mix } from "@features/deepdelve/art/pixel";
import { cracks, stoneTile } from "@features/deepdelve/art/terrain";
import type { Game } from "@features/deepdelve/engine/model";
import { GEODE_SHELL, T } from "@features/deepdelve/engine/tiles";
import { cached } from "@features/deepdelve/render/sprites";

const CRACK_ALL = cracks(4);

export const CRACK = CRACK_ALL.map((_, n) => CRACK_ALL[(n % 4) * 7 + Math.floor(n / 4)]);

export const LADDER: Grid = (() => {
  const w = "#7d5433";
  const W = "#a8784a";
  return Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) => (x === 3 || x === 12 ? w : x > 3 && x < 12 && y % 5 === 2 ? W : null)),
  );
})();

const torchGrid = (f: boolean, holy = false): Grid => {
  const Y = holy ? "#e0f8ff" : "#fff3a0";
  const O = holy ? "#7dd3fc" : "#ffd23f";
  const R = holy ? "#3b82f6" : "#ff8a2a";
  const w = "#6b4423";
  const W = "#8a5a30";
  const k = "#2a2a32";
  return [
    [null, f ? Y : null, null, null],
    [null, f ? O : Y, f ? null : O, null],
    [f ? R : O, Y, O, f ? null : R],
    [null, O, f ? R : O, null],
    [null, W, w, null],
    [k, W, w, k],
    [null, W, w, null],
    [null, W, w, null],
    [null, w, w, null],
  ];
};

export const TORCH = [torchGrid(false), torchGrid(true)];

export const HOLY_TORCH = [torchGrid(false, true), torchGrid(true, true)];

export const sealTile = (depth: number): Grid => {
  const g = stoneTile(depth, 99).map((row) => row.map((c) => mix(c as string, "#000000", 0.35)));
  for (let x = 0; x < 16; x++) if (x % 4 !== 3) g[2][x] = "#c9a04a";
  for (const [x, y] of [
    [2, 6],
    [3, 7],
    [2, 8],
    [7, 5],
    [8, 6],
    [7, 7],
    [8, 8],
    [12, 6],
    [13, 7],
    [12, 8],
  ])
    g[y][x] = "#ffd77a";
  for (let x = 0; x < 16; x++) if (x % 4 !== 1) g[12][x] = "#c9a04a";
  return g;
};

export const ledgerTile = (depth: number): Grid => {
  const g = stoneTile(depth, 77);
  const P = "#f4e2b8";
  const p = "#c9b07a";
  const k = "#6b4423";
  for (let y = 4; y < 12; y++)
    for (let x = 4; x < 12; x++) g[y][x] = x === 4 || y === 4 || x === 11 || y === 11 ? k : (x + y) % 5 ? P : p;
  for (const y of [6, 8, 10]) for (let x = 6; x < 10; x++) g[y][x] = "#8a6a4a";
  g[3][7] = "#ffe9a8";
  return g;
};

const geodeTile = (depth: number): Grid => {
  const g = stoneTile(depth, 91);
  const rim = "#3a2f48";
  const shell = "#6b5a80";
  const gems = ["#c9a6ff", "#7fe3ff", "#ff9ad5"];
  for (let y = 2; y < 14; y++)
    for (let x = 2; x < 14; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 5.8) continue;
      g[y][x] = d > 4.8 ? rim : d > 3.6 ? shell : gems[(x * 3 + y * 5) % 3];
    }
  for (const [x, y] of [
    [6, 6],
    [9, 8],
    [7, 9],
  ])
    g[y][x] = "#ffffff";
  return g;
};

const geodeSection = (depth: number, dx: number, dy: number): Grid => {
  const grid = stoneTile(depth, 91 + (dy + 2) * 5 + dx + 2);
  const crystal = ["#6e539c", "#9674cb", "#c9a6ff", "#e7d2ff", "#7fe3ff", "#ff9ad5"];
  for (let y = 0; y < T; y++)
    for (let x = 0; x < T; x++) {
      const gx = dx * T + x;
      const gy = dy * T + y;
      const angle = Math.atan2(gy - 7.5, gx - 7.5);
      const d = Math.hypot(gx - 7.5, gy - 7.5) + 1.5 * Math.sin(angle * 11);
      const facet = Math.floor((gx + gy + 80) / 8) * 5 + Math.floor((gy - gx + 80) / 11);
      if (d < 26) grid[y][x] = crystal[(facet + Math.floor(d / 5)) % crystal.length];
      else if (d < 29) grid[y][x] = "#4d3867";
      else if (d < 36) grid[y][x] = (gx + gy) % 4 === 0 ? "#8976a2" : "#6b5a80";
      else if (d < 39) grid[y][x] = "#3a2f48";
    }
  return grid;
};

export function geodeGrid(g: Game, i: number, center: number) {
  if (g.map[i] !== GEODE_SHELL && g.map[i + 1] !== GEODE_SHELL)
    return cached(`geode${g.depth}`, () => geodeTile(g.depth));
  const dx = (i % g.W) - (center % g.W);
  const dy = Math.floor(i / g.W) - Math.floor(center / g.W);
  return cached(`geode${g.depth}:${dx}:${dy}`, () => geodeSection(g.depth, dx, dy));
}

export const diamondTile = (depth: number): Grid => {
  const g = stoneTile(depth, 93);
  for (const [y, row] of DIAMOND_GRID.entries()) for (const [x, c] of row.entries()) if (c) g[y][x] = c;
  return g;
};
