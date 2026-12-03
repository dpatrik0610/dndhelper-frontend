import { hex } from "@features/deepdelve/art/pixel";
import { CAMP } from "@features/deepdelve/engine/camp";
import { LIFT_LIGHT, torchRange } from "@features/deepdelve/engine/lighting";
import { blessed, BLESSING_KEYS, mossWardLeft } from "@features/deepdelve/engine/playerEffects";
import { OPEN, ORE0, T } from "@features/deepdelve/engine/tiles";
import { trapCycle } from "@features/deepdelve/engine/traps";
import { landmarkLights } from "@features/deepdelve/render/buildings/landmarks";
import { stationLights } from "@features/deepdelve/render/buildings/stations";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import type { DwarfFrame } from "@features/deepdelve/render/dwarf";
import { drawImpact, glow } from "@features/deepdelve/render/effects";
import { COSMIC_FIRE } from "@features/deepdelve/domain/impacts";
import { drawHotOreSparks } from "@features/deepdelve/render/hotOre";
import { drawStatus } from "@features/deepdelve/render/statusAuras";
import { HARBOR_LIGHTS } from "@features/deepdelve/render/scenery/harbor";

export function drawLights(frame: RenderFrame, surface: CanvasSurface, dwarf: DwarfFrame) {
  const { g, ox, oy, flick, VW, lx, ly, fxNow, r0, r1, c0, c1, p, VH, calm } = frame;
  const { ctx } = surface;
  const pet = g.petActor;
  const { headX, headY, feet } = dwarf;
  const hotOreSparks: { x: number; y: number; seed: number }[] = [];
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
    landmarkLights(ctx, fxNow, ox, CAMP.ground * T + oy, VW);
    stationLights(ctx, frame);
    for (const [x, y] of HARBOR_LIGHTS)
      glow(ctx, x + ox, CAMP.ground * T + oy + y, 14, [255, 200, 110], flick ? 0.24 : 0.2);
  } else {
    glow(ctx, lx + 23, ly - 20, (LIFT_LIGHT - 1) * T, [255, 160, 70], flick ? 0.28 : 0.24);
    glow(ctx, lx + 23, ly - 24, 18, [255, 220, 140], 0.3);
  }
  glow(ctx, headX, headY - 4, 22, [255, 215, 130], dwarf.auraTier ? 0.045 : 0.1);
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
  if (!g.camp && g.hotOre >= 0)
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const i = r * g.W + c;
        if (g.map[i] !== ORE0 + g.hotOre || !g.seen[i] || g.map[i - g.W] !== OPEN) continue;
        hotOreSparks.push({ x: c * T + ox + 8, y: r * T + oy, seed: i });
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
  ctx.globalCompositeOperation = "source-over";

  for (const { x, y, seed } of hotOreSparks) drawHotOreSparks(ctx, x, y, fxNow, seed);
  for (const fx of g.impacts) {
    const x = fx.x + ox;
    const y = fx.y + oy;
    const margin = fx.radius * 1.5 + 30;
    if (x >= -margin && y >= -margin && x <= VW + margin && y <= VH + margin) drawImpact(ctx, fx, x, y, g.now, calm);
  }
  for (const status of BLESSING_KEYS)
    if (blessed(g, status) || (status === "shield" && mossWardLeft(g) > 0)) drawStatus(ctx, status, headX, feet, fxNow);
  if (!g.camp && !g.fainted) {
    if (g.now < p.rootUntil) drawStatus(ctx, "root", headX, feet, fxNow);
    if (g.now < p.chilledUntil) drawStatus(ctx, "chill", headX, feet, fxNow);
    else if (g.now < p.slowUntil) drawStatus(ctx, "slow", headX, feet, fxNow);
    if (g.now < p.poisonUntil) drawStatus(ctx, "poison", headX, feet, fxNow);
    if (g.now < g.dimUntil) drawStatus(ctx, "dim", headX, feet, fxNow);
    if (g.now < p.burnUntil) drawStatus(ctx, "burn", headX, feet, fxNow);
  }
}
