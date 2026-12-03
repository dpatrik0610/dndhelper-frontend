import { NPCS } from "@features/deepdelve/art/npcs";
import { compact, hpColor } from "@features/deepdelve/domain/progression";
import { stationAt } from "@features/deepdelve/engine/camp";
import {
  CHEST,
  bombHitsOf,
  DIAMOND_CELL,
  geodeCenter,
  GILDED_CHEST,
  hpOf,
  IRON_CHEST,
  isChest,
  isGeode,
  LEDGER,
  MIMIC,
  OPEN,
  oreOf,
  SEAL,
  T,
} from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawMineLadder, drawMineTile, mineStone } from "@features/deepdelve/render/mineTiles";
import { drawNpc } from "@features/deepdelve/render/npcs";
import { drawTorch } from "@features/deepdelve/render/supplySprites";
import { CRACK, HOLY_TORCH, LADDER, TORCH } from "@features/deepdelve/render/terrain";
import { drawHazards } from "@features/deepdelve/render/trapEffects";
import { drawTraps } from "@features/deepdelve/render/traps/draw";

export function drawMineFloor(frame: RenderFrame, surface: CanvasSurface) {
  const { g, r0, r1, c0, c1, ox, oy, flick, lx, ly, VW, fxNow } = frame;
  const { draw, ctx, write } = surface;
  const glints: number[] = [];
  const targetCenter = geodeCenter(g, g.target);
  const rock = mineStone();
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      const i = r * g.W + c;
      const cell = g.map[i];
      const center = geodeCenter(g, i);
      if (cell === LEDGER || cell === GILDED_CHEST || cell === DIAMOND_CELL) glints.push(i);
      const chest = isChest(cell);
      drawMineTile(surface, rock, frame, c, r, center, chest);
      if (cell !== OPEN && !chest) {
        const X = c * T + ox;
        const Y = r * T + oy;
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        if (g.map[i + g.W] === OPEN) ctx.fillRect(X, Y + T - 2, T, 2);
        if (c > 0 && g.map[i - 1] === OPEN) ctx.fillRect(X, Y, 1, T);
        if (c < g.W - 1 && g.map[i + 1] === OPEN) ctx.fillRect(X + T - 1, Y, 1, T);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        if (r > 0 && g.map[i - g.W] === OPEN) ctx.fillRect(X, Y, T, 1);
      }
      if (g.ladders.has(i) && !drawMineLadder(ctx, c * T + ox, r * T + oy)) {
        draw(LADDER, c * T + ox, r * T + oy);
      }
      const hit = g.dmg.get(center);
      if (hit) {
        const age = g.now - hit.t;
        const jx = age < 120 ? (Math.floor(age / 40) % 2 ? 1 : -1) : 0;
        const pts = CRACK;
        const shown = Math.ceil(pts.length * Math.min(1, hit.d / hpOf(g, cell)));
        ctx.fillStyle = "rgba(10,8,12,0.85)";
        for (let k = 0; k < shown; k++) ctx.fillRect(c * T + ox + pts[k][0] + jx, r * T + oy + pts[k][1], 1, 1);
        if (age < 160) {
          ctx.fillStyle = `rgba(255,240,210,${0.35 * (1 - age / 160)})`;
          ctx.fillRect(c * T + ox, r * T + oy, T, T);
        }
      }
    }

  const bar = (i: number) => {
    const cell = g.map[i];
    const hp = hpOf(g, cell);
    const left = 1 - (g.dmg.get(geodeCenter(g, i))?.d ?? 0) / hp;
    const X = (i % g.W) * T + ox + 1;
    const Y = Math.floor(i / g.W) * T + oy + 1;
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(X, Y, T - 2, 3);
    ctx.fillStyle = hpColor(left);
    ctx.fillRect(X + 1, Y + 1, Math.max(1, Math.round((T - 4) * left)), 1);
  };
  for (const i of g.dmg.keys()) if (i !== targetCenter && g.map[i] !== OPEN) bar(i);
  if (g.target >= 0) {
    const cell = g.map[g.target];
    const o = oreOf(cell);
    const name =
      cell === SEAL
        ? "Rune seal"
        : cell === LEDGER
          ? "Ledger page"
          : cell === GILDED_CHEST
            ? "Gilded chest"
            : cell === IRON_CHEST
              ? "Iron chest"
              : cell === CHEST || cell === MIMIC
                ? "Chest"
                : isGeode(cell)
                  ? "Geode"
                  : cell === DIAMOND_CELL
                    ? "Diamond"
                    : o >= 0
                      ? g.oreNames[o]
                      : "Stone";
    bar(g.target);
    const bombHits = bombHitsOf(g, cell);
    const blastProgress = bombHits > 1 ? ` · blasts ${g.oreBlasts.get(g.target) ?? 0}/${bombHits}` : "";
    write(
      `${name} · hardness ${compact(hpOf(g, cell))}${blastProgress}`,
      (g.target % g.W) * T + ox + T / 2,
      Math.floor(g.target / g.W) * T + oy - 3,
      o >= 0 || cell === LEDGER || isGeode(cell) || cell === DIAMOND_CELL || isChest(cell) ? "#ffd77a" : "#d6d0c4",
      1,
      6,
    );
  }
  const brackets = (i: number, alpha: number) => {
    const X = (i % g.W) * T + ox;
    const Y = Math.floor(i / g.W) * T + oy;
    ctx.fillStyle = `rgba(255,232,160,${(Math.floor(g.now / 260) % 2 ? 0.95 : 0.6) * alpha})`;
    for (const [a, b] of [
      [0, 0],
      [T - 3, 0],
      [0, T - 1],
      [T - 3, T - 1],
    ])
      ctx.fillRect(X + a, Y + b, 3, 1);
    for (const [a, b] of [
      [0, 0],
      [T - 1, 0],
      [0, T - 3],
      [T - 1, T - 3],
    ])
      ctx.fillRect(X + a, Y + b, 1, 3);
  };
  if (g.target >= 0) brackets(g.target, 1);
  for (const i of g.splash) brackets(i, 0.45);
  for (const i of g.torches) {
    const holy = g.holyTorches.has(i);
    const x = (i % g.W) * T + ox + 8;
    const y = Math.floor(i / g.W) * T + oy;
    const torch = holy ? HOLY_TORCH : TORCH;
    if (!drawTorch(ctx, x, y + 3, fxNow + (frame.calm ? 0 : i * 19), holy)) {
      draw(torch[flick ? 1 : 0], x - 2, y + 5);
    }
  }
  drawTraps(ctx, frame);
  drawHazards(ctx, g, ox, oy);
  if (g.trader >= 0) {
    const x = (g.trader % g.W) * T + ox + 8;
    const ground = (Math.floor(g.trader / g.W) + 1) * T + oy;
    drawNpc(ctx, NPCS.moss, x, ground, VW, fxNow);
    if (stationAt(g) === "trader") write(NPCS.moss.name, x, ground - NPCS.moss.height - 4, "#ffb347", 1, 6);
  }

  ctx.fillStyle = "#4a3020";
  ctx.fillRect(lx - 6, oy, 1, ly - oy - 3);
  ctx.fillRect(lx + 21, oy, 1, ly - oy - 3);
  ctx.fillStyle = "#7d5433";
  ctx.fillRect(lx - 8, ly - 3, 32, 3);
  ctx.fillStyle = "#a8784a";
  ctx.fillRect(lx - 8, ly - 3, 32, 1);
  if (!drawTorch(ctx, lx + 24, ly - 28, fxNow)) draw(TORCH[flick ? 0 : 1], lx + 22, ly - 26);
  return glints;
}
