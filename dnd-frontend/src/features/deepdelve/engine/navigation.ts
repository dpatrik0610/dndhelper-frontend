import type { Game, Monster, Player } from "@features/deepdelve/engine/model";
import { liveMonsters, touches } from "@features/deepdelve/engine/monsterKinds";
import { isOpen, OPEN } from "@features/deepdelve/engine/tiles";

export const sees = (g: Game, ax: number, ay: number, bx: number, by: number) => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
  for (let k = 1; k < n; k++) {
    const t = k / n;
    if (!isOpen(g, Math.floor(ax + (bx - ax) * t), Math.floor(ay + (by - ay) * t))) return false;
  }
  return true;
};

export const FLIERS = new Set([3, 5, 13]);

export const supported = (g: Game, x: number, y: number) => !isOpen(g, x, y + 1) || g.ladders.has(y * g.W + x);

function moves(g: Game, x: number, y: number, fly: boolean): [number, number][] {
  if (fly)
    return (
      [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ] as [number, number][]
    ).filter(([a, b]) => isOpen(g, a, b));
  if (!supported(g, x, y)) return [[x, y + 1]];
  const out: [number, number][] = [];
  for (const d of [-1, 1]) {
    if (isOpen(g, x + d, y)) out.push([x + d, y]);
    else if (isOpen(g, x + d, y - 1) && isOpen(g, x, y - 1)) out.push([x + d, y - 1]);
  }
  if (g.ladders.has(y * g.W + x)) {
    if (isOpen(g, x, y - 1)) out.push([x, y - 1]);
    if (isOpen(g, x, y + 1)) out.push([x, y + 1]);
  }
  return out;
}

export function route(g: Game, m: Monster, fly: boolean, target: Pick<Player, "x" | "y"> = g.player) {
  const W = g.W;
  const firstStep = new Int32Array(W * g.H).fill(-1);
  const start = m.y * W + m.x;
  const blocked = new Set(
    liveMonsters(g)
      .filter((o) => o !== m)
      .map((o) => o.y * W + o.x),
  );
  const q = [start];
  firstStep[start] = start;
  for (let head = 0; head < q.length && head < 2500; head++) {
    const i = q[head];
    const x = i % W;
    const y = Math.floor(i / W);
    if (i !== start && touches(target, x, y) && !blocked.has(i)) return firstStep[i];
    for (const [nx, ny] of moves(g, x, y, fly)) {
      const j = ny * W + nx;
      if (firstStep[j] !== -1 || (i === start && blocked.has(j))) continue;
      firstStep[j] = i === start ? j : firstStep[i];
      q.push(j);
    }
  }
  return -1;
}

export function distanceField(g: Game) {
  const p = g.player;
  const key = p.y * g.W + p.x;
  const d = g.dist;
  d.fill(-1);
  const q = new Int32Array(g.W * g.H);
  let head = 0;
  let tail = 0;
  for (const i of [key, key - g.W]) {
    if (i < 0 || g.map[i] !== OPEN) continue;
    d[i] = 0;
    q[tail++] = i;
  }
  while (head < tail) {
    const i = q[head++];
    const x = i % g.W;
    for (const j of [x > 0 ? i - 1 : -1, x < g.W - 1 ? i + 1 : -1, i - g.W, i + g.W]) {
      if (j < 0 || j >= d.length || d[j] !== -1 || g.map[j] !== OPEN) continue;
      d[j] = Math.min(32000, d[i] + 1);
      q[tail++] = j;
    }
  }
}
