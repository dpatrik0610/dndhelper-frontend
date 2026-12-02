import type { Grid } from "@features/deepdelve/art/pixel";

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

export const FINE = 2;

export function spriteCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export const toCanvas = (grid: Grid) => {
  let c = canvasCache.get(grid);
  if (c) return c;
  c = spriteCanvas(grid[0]?.length || 1, grid.length);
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
