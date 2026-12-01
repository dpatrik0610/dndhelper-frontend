import type { Game, Monster, Tween } from "@features/deepdelve/engine/model";
import { isOpen } from "@features/deepdelve/engine/tiles";

export const WALK_MS = 170;

export const CLIMB_MS = 200;

export const FALL_MS = 90;

export const JUMP_MS = 140;

export const HANG_MS = 260;

export const tweenTo = (a: Tween, x: number, y: number, dur: number) => {
  a.fromX = a.x;
  a.fromY = a.y;
  a.x = x;
  a.y = y;
  a.t = 0;
  a.dur = dur;
};

export const drawPos = (a: Tween) => {
  const k = a.dur > 0 ? Math.min(1, a.t / a.dur) : 1;
  return { x: a.fromX + (a.x - a.fromX) * k, y: a.fromY + (a.y - a.fromY) * k };
};

export function playerPos(g: Game) {
  const p = g.player;
  const pos = drawPos(p);
  const rise = JUMP_MS * (p.jumpH > 1 ? 1.6 : 1) + HANG_MS * 0.85;
  const since = g.now - p.jumpAt;
  if (p.jumpH && !p.fell && since < rise && p.y === p.jumpTop) {
    const k = 1 - (1 - since / rise) ** 2;
    return { x: pos.x, y: p.jumpTop + p.jumpH * (1 - k) };
  }
  if (p.fell === 1 && p.t < p.dur) {
    const k = p.t / p.dur;
    return { x: pos.x, y: p.fromY + (p.y - p.fromY) * k * k };
  }
  return pos;
}

export function stretch(g: Game): [number, number] {
  const p = g.player;
  const land = (g.now - p.landAt) / 140;
  if (p.landAt && land < 1) return [1 + 0.12 * (1 - land), 1 - 0.12 * (1 - land)];
  if (p.jumpH && g.now - p.jumpAt < 140) return [0.92, 1.1];
  if (p.fell > 1) return [0.94, 1.08];
  return [1, 1];
}

export function knockback(g: Game, m: Monster, tiles: number) {
  if (m.wormBody) return;
  const dir = Math.sign(m.x - g.player.x) || g.player.face;
  let to = m.x;
  for (let k = 0; k < tiles; k++) {
    const nx = to + dir;
    if (!isOpen(g, nx, m.y) || g.monsters.some((o) => o !== m && o.x === nx && o.y === m.y)) break;
    to = nx;
  }
  if (to !== m.x) tweenTo(m, to, m.y, 90);
}
