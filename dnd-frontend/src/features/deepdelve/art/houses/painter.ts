import { blank, type Grid, rng } from "@features/deepdelve/art/pixel";
import { HOUSE_H, HOUSE_W } from "./layout";

export type Paint = {
  g: Grid;
  dx: number;
  put: (x: number, y: number, c: string) => void;
  rect: (x: number, y: number, w: number, h: number, c: string) => void;
  r: () => number;
};

export const painter = (seed: number): Paint => {
  const g = blank(HOUSE_W, HOUSE_H);
  const p: Paint = {
    g,
    dx: 0,
    put: (x, y, c) => {
      const X = x + p.dx;
      if (X >= 0 && X < HOUSE_W && y >= 0 && y < HOUSE_H) g[y][X] = c;
    },
    rect: (x, y, w, h, c) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.put(x + i, y + j, c);
    },
    r: rng(seed),
  };
  return p;
};
export const pick = (r: () => number, list: string[]) => list[Math.floor(r() * list.length)];
