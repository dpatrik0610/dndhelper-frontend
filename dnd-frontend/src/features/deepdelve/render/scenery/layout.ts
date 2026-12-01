import { CAMP } from "@features/deepdelve/engine/camp";

export type Ctx = CanvasRenderingContext2D;

export type Glow = (ctx: Ctx, x: number, y: number, r: number, rgb: number[], a: number) => void;

export const T = 16;

export const LIFT_X = CAMP.lift * T + 8;

export const ARCH = { half: 25, rise: 50, top: 76 };

export const WARDEN = 196;

export const TAVERN = 560;

export const LIGHTHOUSE = 1214;

export const ANVIL_PEAK = 128;

export const ridge = (x: number, seed: number) =>
  Math.sin(x / 9 + seed) * 1.5 + Math.sin(x / 23 + seed * 2) * 3 + Math.sin(x / 4.3 + seed) * 0.8;

export const hash = (x: number, y = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
