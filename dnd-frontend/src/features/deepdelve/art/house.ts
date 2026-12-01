import type { Grid } from "@features/deepdelve/art/pixel";
import { BUILDERS } from "./houses/buildings";
import { GROUNDS } from "./houses/grounds";
import { OX } from "./houses/layout";
import { painter } from "./houses/painter";

export { HOUSE_H, HOUSE_LEVELS } from "./houses/layout";

export function houseSprite(level: number): Grid {
  const lv = Math.max(1, Math.min(BUILDERS.length, level));
  const p = painter(lv * 977);
  GROUNDS[lv - 1](p);
  p.dx = OX;
  BUILDERS[lv - 1](p);
  return p.g;
}

export function houseIcon(level: number): Grid {
  const g = houseSprite(level);
  const used = g[0].map((_, x) => g.some((row) => row[x]));
  const a = used.indexOf(true);
  const b = used.lastIndexOf(true);
  return g.map((row) => row.slice(a, b + 1));
}
