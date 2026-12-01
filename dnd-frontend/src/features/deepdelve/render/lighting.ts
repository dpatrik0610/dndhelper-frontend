import { FORGE_H, FORGE_LEVELS, FORGE_SPOTS } from "@features/deepdelve/art/forge";
import { HOUSE_H, HOUSE_LEVELS } from "@features/deepdelve/art/house";
import { hex } from "@features/deepdelve/art/pixel";
import { SETS } from "@features/deepdelve/domain/gear";
import { CAMP } from "@features/deepdelve/engine/camp";
import { WARD_RADIUS } from "@features/deepdelve/engine/charges";
import { warded } from "@features/deepdelve/engine/playerEffects";
import { LIFT_LIGHT, torchRange } from "@features/deepdelve/engine/lighting";
import { playerPos } from "@features/deepdelve/engine/coordinates";
import { blessed, BLESSING_KEYS } from "@features/deepdelve/engine/playerEffects";
import { OPEN, ORE0, T } from "@features/deepdelve/engine/tiles";
import { trapCycle } from "@features/deepdelve/engine/traps";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import type { DwarfFrame } from "@features/deepdelve/render/dwarf";
import { drawBurn, drawConstellation, drawImpact, drawStatus, glow, spark } from "@features/deepdelve/render/effects";
import { COSMIC_FIRE } from "@features/deepdelve/domain/impacts";
import { gearAura, gearSparks } from "@features/deepdelve/render/gearEffects";
import { HARBOR_LIGHTS } from "@features/deepdelve/render/scenery/harbor";
import { islandLights } from "@features/deepdelve/render/scenery/island";

export function drawLights(frame: RenderFrame, surface: CanvasSurface, dwarf: DwarfFrame) {
  const { g, ox, oy, flick, VW, lx, ly, fxNow, r0, r1, c0, c1, p, VH, calm } = frame;
  const { ctx } = surface;
  const pet = g.petActor;
  const { tiers } = g;
  const { headX, headY, feet, auras } = dwarf;
  ctx.globalCompositeOperation = "lighter";
  for (const i of g.torches)
    glow(
      ctx,
      (i % g.W) * T + ox + 8,
      Math.floor(i / g.W) * T + oy + 6,
      torchRange(g, i) * T,
      g.holyTorches.has(i) ? [90, 170, 255] : [255, 150, 60],
      0.2,
    );
  for (const t of g.traps)
    if (g.seen[t.i] && (t.key === "magma" || (t.key === "geyser" && trapCycle(g, t)?.active)))
      glow(ctx, (t.i % g.W) * T + ox + 8, Math.floor(t.i / g.W) * T + oy + 12, 1.4 * T, [255, 110, 40], 0.22);
  if (g.camp) {
    const lv = g.forgeLevel;
    const fire = hex(FORGE_LEVELS[lv - 1].look.fire[1]);
    const cx = CAMP.forge * T + ox + 1;
    const top = CAMP.ground * T + oy - FORGE_H;
    glow(ctx, cx, top + FORGE_SPOTS.mouth + 3, 36 + lv * 2, fire, flick ? 0.26 : 0.2);
    if (lv >= 7) glow(ctx, cx, CAMP.ground * T + oy, 24, [255, 90, 30], 0.18);
    if (lv >= 8) glow(ctx, cx, top + FORGE_SPOTS.chimney - 2, 16, fire, flick ? 0.3 : 0.22);
    if (lv >= 10) glow(ctx, cx, top + 3, 20 + Math.sin(g.now / 300) * 3, [215, 225, 255], 0.4);
    islandLights(ctx, glow, g.now, ox, CAMP.ground * T + oy, VW);
    const hl = Math.max(1, Math.min(HOUSE_LEVELS.length, g.houseLevel));
    const spots = HOUSE_LEVELS[hl - 1].spots;
    const hx0 = CAMP.house * T + 8 + ox - spots.door;
    const hy0 = CAMP.ground * T + oy - HOUSE_H;
    for (const [x, y, r] of spots.lights) glow(ctx, hx0 + x, hy0 + y, r, [255, 200, 110], flick ? 0.2 : 0.16);
    glow(ctx, CAMP.market * T + ox + 8, CAMP.ground * T + oy - 20, 20, [255, 200, 110], 0.1);
    glow(
      ctx,
      CAMP.smith * T + ox + 14,
      CAMP.ground * T + oy - 10,
      14,
      [255, 140, 50],
      g.now % 1300 < 160 ? 0.28 : 0.14,
    );
    glow(ctx, CAMP.church * T + ox + 12, CAMP.ground * T + oy - 21, 16, [255, 210, 150], flick ? 0.2 : 0.16);
    for (const [x, y] of HARBOR_LIGHTS)
      glow(ctx, x + ox, CAMP.ground * T + oy + y, 14, [255, 200, 110], flick ? 0.24 : 0.2);
  } else {
    glow(ctx, lx + 23, ly - 20, (LIFT_LIGHT - 1) * T, [255, 160, 70], flick ? 0.28 : 0.24);
    glow(ctx, lx + 23, ly - 24, 18, [255, 220, 140], 0.3);
  }
  glow(ctx, headX, headY - 4, 22, [255, 215, 130], 0.1);
  for (const b of g.bolts)
    glow(
      ctx,
      b.x * T + ox,
      b.y * T + oy,
      b.big ? 22 : 14,
      b.cosmic ? COSMIC_FIRE.rgb : b.big ? [255, 90, 40] : [255, 140, 50],
      b.big ? 0.6 : 0.45,
    );
  if (pet?.art.light) glow(ctx, pet.px * T + ox + 8, (pet.py + 0.5) * T + oy, 14, hex(pet.art.light), 0.3);
  if (pet?.key === "dragon") glow(ctx, pet.px * T + ox + 9, (pet.py + 0.5) * T + oy, 12, [255, 120, 40], 0.18);
  for (const a of auras) gearAura(ctx, a.x, a.y, a.tier, fxNow, a.seed);
  if (!g.camp && g.hotOre >= 0)
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const i = r * g.W + c;
        if (g.map[i] !== ORE0 + g.hotOre || !g.seen[i] || g.map[i - g.W] !== OPEN) continue;
        auras.push({ x: c * T + ox + 8, y: r * T + oy, tier: 7, seed: i });
        glow(ctx, c * T + ox + 8, r * T + oy + 2, 10, [255, 140, 50], 0.1);
      }
  if (!g.camp && g.glowOre !== undefined && g.glowOre >= 0) {
    const pulse = 0.09 + Math.sin(g.now / 420) * 0.03;
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++)
        if (g.map[r * g.W + c] === ORE0 + g.glowOre && Math.hypot(c - p.x, r - p.y) <= 9)
          glow(ctx, c * T + ox + 8, r * T + oy + 8, 14, [194, 122, 255], pulse);
  }
  for (const ch of g.charges)
    glow(
      ctx,
      (ch.i % g.W) * T + ox + 8,
      Math.floor(ch.i / g.W) * T + oy + 8,
      18,
      [191, 230, 255],
      Math.floor(g.now / 60) % 2 ? 0.5 : 0.25,
    );
  const set = SETS[tiers.helm];
  if (tiers.helm >= 8 && set.gem) glow(ctx, headX, headY + 4, 20, hex(set.gem), 0.18);
  ctx.globalCompositeOperation = "source-over";

  for (const a of auras) gearSparks(ctx, a.x, a.y, a.tier, fxNow, a.seed);
  if (tiers.helm === 10 && !g.asleep) drawConstellation(ctx, headX, headY + 1, fxNow, g.stats.setBonus === 10);

  if (warded(g)) {
    const pos2 = playerPos(g);
    const cx = (pos2.x + 0.5) * T + ox;
    const cy = (pos2.y + 0.4) * T + oy;
    const since = g.now - g.wardPulse;
    const flash = since < 260 ? 1 - since / 260 : 0;
    const R = WARD_RADIUS * T;
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, cx, cy, R, [150, 80, 230], 0.08 + 0.12 * flash);
    ctx.globalCompositeOperation = "source-over";
    const n = Math.round(2 * Math.PI * R);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const wave = Math.sin(a * 6 + fxNow / 300);
      ctx.globalAlpha = (0.18 + 0.14 * wave + 0.5 * flash) * (k % 3 === 0 ? 1.4 : 1);
      ctx.fillStyle = wave > 0.7 ? "#f0d8ff" : "#c27aff";
      ctx.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 0.92), 1, 1);
    }
    if (flash) {
      const r2 = R * (1 - flash * 0.6);
      ctx.globalAlpha = flash * 0.6;
      ctx.fillStyle = "#e8c8ff";
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * r2), Math.round(cy + Math.sin(a) * r2 * 0.92), 1, 1);
      }
    }
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#f0d8ff";
    for (let k = 0; k < 3; k++) {
      const a = fxNow / 900 + (k * Math.PI * 2) / 3;
      spark(ctx, cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3) * 0.92, 2);
    }
    ctx.globalAlpha = 1;
  }
  for (const fx of g.impacts) {
    const x = fx.x + ox;
    const y = fx.y + oy;
    const margin = fx.radius * 1.5 + 30;
    if (x >= -margin && y >= -margin && x <= VW + margin && y <= VH + margin) drawImpact(ctx, fx, x, y, g.now, calm);
  }
  for (const status of BLESSING_KEYS) if (blessed(g, status)) drawStatus(ctx, status, headX, feet, fxNow);
  if (!g.camp && !g.fainted) {
    if (g.now < p.rootUntil) drawStatus(ctx, "root", headX, feet, fxNow);
    if (g.now < p.slowUntil) drawStatus(ctx, "slow", headX, feet, fxNow);
    if (g.now < p.poisonUntil) drawStatus(ctx, "poison", headX, feet, fxNow);
    if (g.now < g.dimUntil) drawStatus(ctx, "dim", headX, feet, fxNow);
    if (g.now < p.burnUntil) drawBurn(ctx, headX, feet, 20, 24, fxNow, calm);
  }
}
