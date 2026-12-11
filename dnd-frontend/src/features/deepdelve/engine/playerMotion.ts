import type { Game } from "@features/deepdelve/engine/model";
import { rand } from "@features/deepdelve/engine/tiles";

export const ENCUMBERED_SLOW: [number, number] = [1.5, 4];

const ENCUMBERED_SWING: [number, number] = [1.15, 1.6];

export const OVERLOADED = 0.5;

export const scaled = ([lo, hi]: [number, number], b: number) => lo + (hi - lo) * b;

export const hardCap = (g: Game) => Math.floor(g.stats.capacity * g.overload);

export const encumbered = (g: Game) => !g.camp && g.carried > g.stats.capacity;

export const burden = (g: Game) =>
  encumbered(g) ? Math.min(1, (g.carried - g.stats.capacity) / Math.max(1, hardCap(g) - g.stats.capacity)) : 0;

export const DASH_MS = 110;

export function swing(g: Game, cleaving = false, speedMultiplier = 1) {
  const p = g.player;
  const slow = (g.now < p.slowUntil ? 1.5 : 1) * (encumbered(g) ? scaled(ENCUMBERED_SWING, burden(g)) : 1);
  p.nextSwing = g.now + (g.stats.swingMs * slow) / speedMultiplier;
  p.strikeUntil = g.now + 140;
  p.swingAt = g.now;
  p.cleaving = cleaving;
  return rand() < g.stats.critZone;
}
