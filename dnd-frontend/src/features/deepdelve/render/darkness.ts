import { PET_LIGHT } from "@features/deepdelve/engine/companions";
import { CHARTED, LIFT_LIGHT, lightRadius, torchRange } from "@features/deepdelve/engine/lighting";
import {
  ELEMENTAL_KIND,
  exposedWormPart,
  isWyrm,
  magmaWormParts,
  WYRM_H,
  WYRM_W,
} from "@features/deepdelve/engine/monsterKinds";
import { drawPos } from "@features/deepdelve/engine/coordinates";
import { GILDED_CHEST, nearMotherlode, OPEN, oreOf, T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import type { DwarfFrame } from "@features/deepdelve/render/dwarf";
import { glow } from "@features/deepdelve/render/effects";

export function drawDarkness(frame: RenderFrame, surface: CanvasSurface, dwarf: DwarfFrame, glints: number[]) {
  const { g, VW, VH, r0, r1, c0, c1, ox, oy, lx, ly, p } = frame;
  const { dctx, ctx, dark, write } = surface;
  const pet = g.petActor;
  const { headX, headY } = dwarf;
  const hum = nearMotherlode(g);
  const fl = hum
    ? Math.round(Math.sin(g.now / 47) * 3 + Math.sin(g.now / 13) * 2)
    : Math.floor(g.now / 130) % 2
      ? 2
      : 0;
  if (!g.camp) {
    dctx.globalCompositeOperation = "source-over";
    dctx.clearRect(0, 0, VW, VH);
    dctx.fillStyle = g.depth === 7 ? "rgb(18,5,2)" : "rgb(3,2,6)";
    dctx.fillRect(0, 0, VW, VH);
    dctx.globalCompositeOperation = "destination-out";
    dctx.fillStyle = "rgba(0,0,0,0.13)";
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const i = r * g.W + c;
        if (g.seen[i] && g.map[i] === OPEN) dctx.fillRect(c * T + ox, r * T + oy, T, T);
      }
    const black = [0, 0, 0];
    glow(dctx, headX, headY, (lightRadius(g) + (g.asleep ? -0.8 : 0)) * T + fl, black, 1);
    glow(dctx, lx + 23, ly - 20, LIFT_LIGHT * T + fl, black, 1);
    for (const i of g.torches)
      glow(dctx, (i % g.W) * T + ox + 8, Math.floor(i / g.W) * T + oy + 6, torchRange(g, i) * T + fl, black, 0.95);
    for (const b of g.bolts) glow(dctx, b.x * T + ox, b.y * T + oy, (b.big ? 2.6 : 1.8) * T, black, 0.95);
    for (const f of g.fuses)
      glow(dctx, (f.i % g.W) * T + ox + 8, Math.floor(f.i / g.W) * T + oy + 8, 1.6 * T, black, 0.8);
    for (const s of g.spits) glow(dctx, s.x * T + ox, s.y * T + oy, 3 * T, black, 0.95);
    for (const m of g.monsters)
      if (isWyrm(m) && m.awake) {
        const mp = drawPos(m);
        glow(dctx, (mp.x + WYRM_W / 2) * T + ox, (mp.y + 1 - WYRM_H / 2) * T + oy, 3.5 * T, black, 0.7);
      }
    for (const m of g.monsters)
      if (m.wormBody) {
        for (const part of magmaWormParts(m)) {
          const pos = drawPos(part);
          const lit = exposedWormPart(g, pos);
          glow(dctx, (pos.x + 0.5) * T + ox, (pos.y + 0.5) * T + oy, T * (lit ? 1.5 : 0.6), black, lit ? 0.8 : 0.3);
        }
      }
    if (g.trader >= 0) {
      const tx = (g.trader % g.W) * T + ox + 15;
      const ty = Math.floor(g.trader / g.W) * T + oy + 12;
      glow(dctx, tx, ty, 2.6 * T + fl, black, 0.9);
    }
    const petLight = pet && PET_LIGHT[pet.key];
    if (pet && petLight) glow(dctx, pet.px * T + ox + 8, (pet.py + 0.5) * T + oy, petLight * T, black, 0.9);
    for (const m of g.monsters)
      if (m.kind === 5 || m.kind === 7 || m.kind === 10 || m.kind === ELEMENTAL_KIND) {
        const mp = drawPos(m);
        glow(dctx, (mp.x + 0.5) * T + ox, (mp.y + 0.5) * T + oy, T * 1.2, black, 0.6);
      }
    ctx.drawImage(dark, 0, 0);
    if (g.depth === 7) {
      ctx.fillStyle = `rgba(255,90,30,${0.035 + 0.015 * Math.sin(g.now / 700)})`;
      ctx.fillRect(0, 0, VW, VH);
      for (let k = 0; k < 46; k++) {
        const sx = ((k * 7919) % 997) / 997;
        const sp = 0.012 + ((k * 31) % 17) / 1000;
        const ey = VH - ((g.now * sp + (((k * 4271) % 1009) / 1009) * (VH + 40)) % (VH + 40)) + 20;
        const ex = sx * VW + Math.sin(g.now / 600 + k) * 6;
        const hot = (k + Math.floor(g.now / 140)) % 5 === 0;
        ctx.globalAlpha = 0.35 + 0.5 * Math.min(1, ey / VH);
        ctx.fillStyle = hot ? "#ffd23f" : k % 3 ? "#ff6a1a" : "#ff9a3a";
        ctx.fillRect(Math.round(ex), Math.round(ey), k % 4 ? 1 : 2, k % 4 ? 1 : 2);
      }
      ctx.globalAlpha = 1;
    }
    const sight = g.stats.oreSight;
    if (sight > 0) {
      const lit = lightRadius(g);
      const pulse = 0.35 + 0.25 * Math.sin(g.now / 300);
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const o = oreOf(g.map[r * g.W + c]);
          const d = Math.hypot(c - p.x, r - (p.y - 1));
          if (o < 0 || d <= lit - 0.5 || d > lit + sight) continue;
          const fade = 1 - (d - lit) / (sight + 1);
          ctx.globalAlpha = 0.3 * fade;
          ctx.strokeStyle = g.oreColors[o];
          ctx.strokeRect(c * T + ox + 0.5, r * T + oy + 0.5, T - 1, T - 1);
          ctx.globalAlpha = pulse * fade;
          ctx.fillStyle = g.oreColors[o];
          ctx.fillRect(c * T + ox + 7, r * T + oy + 7, 2, 2);
        }
      ctx.globalAlpha = 1;
    }
    if (g.boons.has("chart")) {
      const blink = 0.55 + 0.35 * Math.sin(g.now / 260);
      ctx.fillStyle = `rgba(255,215,122,${blink})`;
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const cell = g.map[r * g.W + c];
          if (!CHARTED.includes(cell)) continue;
          const X = c * T + ox;
          const Y = r * T + oy;
          for (let k = 0; k < 6; k++) {
            ctx.fillRect(X + 4 + k, Y + 4 + k, 2, 2);
            ctx.fillRect(X + 10 - k, Y + 4 + k, 2, 2);
          }
        }
      if (g.motherlode >= 0 && !g.richFound) {
        const X = (g.motherlode % g.W) * T + ox + 8;
        const Y = Math.floor(g.motherlode / g.W) * T + oy + 8;
        ctx.strokeStyle = `rgba(255,215,122,${blink})`;
        ctx.strokeRect(X - 4.5 * T, Y - 3 * T, 9 * T, 6 * T);
        write("Motherlode", X, Y - 3 * T - 3, "#ffd77a", blink, 7);
      }
    }
    for (const at of glints) {
      const lc = at % g.W;
      const lr = Math.floor(at / g.W);
      if ((lc - p.x) ** 2 + (lr - p.y) ** 2 > 100 || Math.floor((g.now + at * 97) / 220) % 7 >= 2) continue;
      const X = lc * T + ox + 7;
      const Y = lr * T + oy + 7;
      ctx.fillStyle = g.map[at] === GILDED_CHEST ? "#fff0a0" : "#fff3c8";
      ctx.fillRect(X, Y - 2, 1, 5);
      ctx.fillRect(X - 2, Y, 5, 1);
    }
  }
}
