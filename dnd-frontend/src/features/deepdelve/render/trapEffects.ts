import { raster } from "@features/deepdelve/art/pixel";
import type { Game } from "@features/deepdelve/engine/model";
import { GOLEM_KIND, SLAM_RANGE, SLAM_WINDUP_MS } from "@features/deepdelve/engine/monsterKinds";
import { T } from "@features/deepdelve/engine/tiles";
import { frostVentCells, trapCycle } from "@features/deepdelve/engine/traps";
import { spark } from "@features/deepdelve/render/effects";
import { wave } from "@features/deepdelve/render/gearEffects";
import { toCanvas } from "@features/deepdelve/render/sprites";

export const FLAME = [".a.", ".a.", "aba", "aba", "abcba", "abcba", ".aba."];

const GRATE: Record<string, string> = { frost: "#6f90ab", geyser: "#a0402a", draft: "#4a4060" };

const PLUME: Record<string, string> = { frost: "200,240,255", geyser: "255,120,40", draft: "40,30,70" };

const FROST_PUFF = raster(
  [
    ".......ooo.....",
    "...ooooomoo....",
    "..ommhmmmomoo..",
    ".omhhhhhmmmmoo.",
    "oommhmmmhmmmooo",
    ".oommmmmmmmooo.",
    "...oooooooo....",
  ],
  { o: "rgba(116,175,226,0.24)", m: "rgba(168,215,250,0.52)", h: "rgba(225,247,255,0.72)" },
);

function drawFrostBreeze(
  ctx: CanvasRenderingContext2D,
  g: Game,
  vent: number,
  ox: number,
  oy: number,
  progress: number,
  calm: boolean,
) {
  const center = ((vent % g.W) + 0.5) * T + ox;
  const floor = (Math.floor(vent / g.W) + 1) * T + oy;
  const strength = calm ? 1 : 0.7 + Math.sin(progress * Math.PI) * 0.3;
  const puff = toCanvas(FROST_PUFF);
  ctx.save();
  ctx.beginPath();
  for (const cell of frostVentCells(g, vent)) {
    ctx.rect((cell % g.W) * T + ox, Math.floor(cell / g.W) * T + oy, T, T);
  }
  ctx.clip();
  for (let k = 0; k < 12; k++) {
    const band = Math.floor(k / 2) % 3;
    const direction = k % 2 === 0 ? -1 : 1;
    const phase = wave(calm ? 0 : g.now, vent + k, 680 + band * 140);
    const x = center + direction * (2 + phase * (30 + band * 3));
    const y = floor - 5 - phase * (9 + band * 16);
    const width = 12 + phase * 16;
    const height = width * (puff.height / puff.width);
    ctx.globalAlpha = strength * (0.2 + Math.sin(phase * Math.PI) * 0.72);
    ctx.drawImage(puff, Math.round(x - width / 2), Math.round(y - height / 2), Math.round(width), Math.round(height));
  }
  ctx.restore();
}

export function drawTraps(ctx: CanvasRenderingContext2D, g: Game, ox: number, oy: number, calm: boolean) {
  const now = calm ? 0 : g.now;
  for (const t of g.traps) {
    if (!g.seen[t.i]) continue;
    const X = (t.i % g.W) * T + ox;
    const Y = Math.floor(t.i / g.W) * T + oy;
    const floor = Y + T;
    const since = g.now - t.firedAt;
    const blink = Math.floor(now / 240) % 2 === 0;
    if (t.key === "spikes") {
      ctx.fillStyle = "rgba(120,110,100,0.55)";
      ctx.fillRect(X + 2, floor - 2, 12, 2);
      if (since < 500) {
        ctx.fillStyle = "#e8e2d6";
        for (let k = 0; k < 4; k++) {
          ctx.fillRect(X + 3 + k * 3, floor - 8, 1, 6);
          ctx.fillRect(X + 3 + k * 3, floor - 9, 1, 1);
        }
      }
    } else if (t.key === "tripwire" && !t.sprung) {
      ctx.fillStyle = "rgba(201,176,122,0.7)";
      ctx.fillRect(X, floor - 5, T, 1);
      ctx.fillRect(X, floor - 7, 1, 7);
      ctx.fillRect(X + T - 1, floor - 7, 1, 7);
    } else if (t.key === "bones" && !t.sprung) {
      ctx.fillStyle = "#e8dcc0";
      for (let k = 0; k < 5; k++) ctx.fillRect(X + 1 + k * 3, floor - 6 + (k % 2), 2, 1);
      ctx.fillRect(X + 7, floor - 4, 3, 3);
      ctx.fillStyle = "#1c1410";
      ctx.fillRect(X + 7, floor - 3, 1, 1);
      ctx.fillRect(X + 9, floor - 3, 1, 1);
    } else if (t.key === "magma") {
      ctx.fillStyle = Math.floor(now / 400 + t.i) % 2 ? "#ff6a2a" : "#ff8a3a";
      ctx.fillRect(X + 1, floor - 3, 14, 3);
      ctx.fillStyle = "#3a1a12";
      for (const k of [3, 7, 12]) ctx.fillRect(X + k, floor - 3, 1, 2);
      ctx.fillStyle = "#ffc065";
      for (let k = 0; k < 3; k++) {
        const rise = wave(now, t.i + k, 950 + k * 140);
        ctx.globalAlpha = 1 - rise;
        ctx.fillRect(X + 3 + k * 4, floor - 4 - Math.round(rise * 9), 1, 2);
      }
      ctx.globalAlpha = 1;
    } else if (t.key === "rune") {
      const armed = t.fireAt > 0;
      if (t.sprung && !armed) continue;
      ctx.fillStyle = armed ? (blink ? "#ff4a3a" : "#ffd23f") : "rgba(180,138,255,0.35)";
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        ctx.fillRect(Math.round(X + 7.5 + Math.cos(a) * 6), Math.round(floor - 3 + Math.sin(a) * 2), 1, 1);
      }
      ctx.fillRect(X + 7, floor - 4, 2, 2);
    } else if (t.key === "shards") {
      ctx.fillStyle = "rgba(201,214,255,0.6)";
      ctx.fillRect(X + 7, floor - 6, 2, 2);
      if (t.target >= 0) {
        const tx = (t.target % g.W) * T + ox;
        const ty = Math.floor(t.target / g.W) * T + oy + T;
        const left = Math.max(0, Math.min(1, (t.armedAt - g.now) / 700));
        ctx.fillStyle = `rgba(157,182,255,${blink ? 0.9 : 0.5})`;
        ctx.fillRect(tx + 2, ty - 1, 12, 1);
        ctx.fillRect(tx + 7, ty - 3, 2, 3);
        ctx.fillStyle = "#e8eeff";
        ctx.fillRect(tx + 7, ty - 4 - left * 3 * T, 2, 5);
      }
    } else if (GRATE[t.key]) {
      ctx.fillStyle = GRATE[t.key];
      ctx.fillRect(X + 3, floor - 2, 10, 2);
      ctx.fillStyle = "#1c1410";
      for (const k of [5, 8, 11]) ctx.fillRect(X + k, floor - 2, 1, 2);
      const cyc = trapCycle(g, t);
      if (cyc?.active && t.key === "frost") {
        drawFrostBreeze(ctx, g, t.i, ox, oy, cyc.progress, calm);
      } else if (cyc?.active) {
        const flick = 0.45 + 0.15 * Math.sin(now / 120 + t.i);
        ctx.fillStyle = `rgba(${PLUME[t.key]},${flick})`;
        if (t.key === "draft") {
          for (let k = 0; k < 10; k++) {
            const a = now / 150 + k * 0.63;
            ctx.fillRect(
              Math.round(X + 8 + Math.cos(a) * (6 + k * 3)),
              Math.round(floor - 8 - Math.sin(a) * (4 + k)),
              2,
              2,
            );
          }
        } else {
          const plume = ctx.createLinearGradient(0, floor - 3 * T, 0, floor);
          plume.addColorStop(0, "transparent");
          plume.addColorStop(0.25, `rgba(${PLUME[t.key]},${flick})`);
          plume.addColorStop(1, "#d83b19");
          ctx.fillStyle = plume;
          ctx.fillRect(X + 3, floor - 3 * T, 10, 3 * T - 2);
          ctx.fillStyle = "#ffe595";
          for (let k = 0; k < 8; k++) {
            const rise = wave(now, t.i + k, 475 + k * 58);
            ctx.globalAlpha = 0.92 - rise * 0.65;
            ctx.fillRect(X + 5 + (k % 4) * 2, floor - 7 - Math.round(rise * 39), 1, 3 + (k % 3));
          }
          ctx.globalAlpha = 1;
        }
      } else if (cyc?.warn) {
        ctx.fillStyle = `rgba(${PLUME[t.key]},${blink ? 0.88 : 0.46})`;
        spark(ctx, X + 8, floor - 5, 2);
        ctx.fillRect(X + 4, floor - 9, 1, 2);
        ctx.fillRect(X + 11, floor - 11, 1, 2);
      }
    }
  }
}

export function drawHazards(ctx: CanvasRenderingContext2D, g: Game, ox: number, oy: number) {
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
