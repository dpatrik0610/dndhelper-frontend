import type { Game } from "@features/deepdelve/engine/model";
import { GOLEM_KIND, SLAM_RANGE, SLAM_WINDUP_MS } from "@features/deepdelve/engine/monsterKinds";
import { T } from "@features/deepdelve/engine/tiles";

export function drawHazards(ctx: CanvasRenderingContext2D, g: Game, ox: number, oy: number) {
  for (const [from, { to, at }] of g.veinCrawls) {
    const x = ((from % g.W) + 0.5) * T + ox;
    const y = (Math.floor(from / g.W) + 0.5) * T + oy;
    const tx = ((to % g.W) + 0.5) * T + ox;
    const ty = (Math.floor(to / g.W) + 0.5) * T + oy;
    ctx.fillStyle = Math.floor((at - g.now) / 75) % 2 ? "#45d08f" : "#b2ffd6";
    for (let n = 0; n <= 4; n++)
      ctx.fillRect(x + ((tx - x) * n) / 4 - 1, y + ((ty - y) * n) / 4 - 1, 2, 2);
  }
  for (const [i, until] of g.embers) {
    const X = (i % g.W) * T + ox;
    const floor = (Math.floor(i / g.W) + 1) * T + oy;
    const fade = Math.min(1, (until - g.now) / 800);
    for (let k = 0; k < 4; k++) {
      const lit = Math.floor(g.now / 90 + k * 3 + i) % 3;
      ctx.fillStyle = lit ? `rgba(255,138,42,${0.8 * fade})` : `rgba(255,214,90,${fade})`;
      ctx.fillRect(X + 2 + k * 4, floor - 2 - (lit ? 0 : 1), 2, lit ? 2 : 3);
    }
  }
  for (const m of g.monsters) {
    if (m.kind !== GOLEM_KIND || !m.slamAt || m.hp <= 0) continue;
    const left = Math.max(0, (m.slamAt - g.now) / SLAM_WINDUP_MS);
    const floor = (m.y + 1) * T + oy;
    ctx.fillStyle = `rgba(157,182,255,${0.35 + 0.45 * (1 - left) * (Math.floor(g.now / 80) % 2 ? 1 : 0.6)})`;
    ctx.fillRect((m.x - SLAM_RANGE) * T + ox, floor - 2, (SLAM_RANGE * 2 + 1) * T, 2);
  }
}
