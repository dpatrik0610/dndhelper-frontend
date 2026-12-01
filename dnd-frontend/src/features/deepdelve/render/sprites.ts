import type { Grid } from "@features/deepdelve/art/pixel";
import { oreTile } from "@features/deepdelve/art/terrain";

const canvasCache = new WeakMap<Grid, HTMLCanvasElement>();

const gridCache = new Map<string, Grid>();

export const cached = (key: string, make: () => Grid) => {
  let g = gridCache.get(key);
  if (!g) {
    g = make();
    gridCache.set(key, g);
  }
  return g;
};

export const oreIcon = (i: number) => cached(`icon${i}`, () => oreTile(i, Math.floor(i / 2) + 1));

export const FINE = 2;

export const toCanvas = (grid: Grid) => {
  let c = canvasCache.get(grid);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = grid[0]?.length || 1;
  c.height = grid.length;
  const x = c.getContext("2d");
  if (x)
    grid.forEach((row, y) => {
      row.forEach((col, i) => {
        if (!col) return;
        x.fillStyle = col;
        x.fillRect(i, y, 1, 1);
      });
    });
  canvasCache.set(grid, c);
  return c;
};
