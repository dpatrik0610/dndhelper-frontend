import { dwarfParts, item, sleeper } from "@features/deepdelve/art/gear";
import { type Grid, tint } from "@features/deepdelve/art/pixel";
import type { GearSlot } from "@features/deepdelve/domain/gear";
import { WARD_SET } from "@features/deepdelve/engine/playerEffects";
import { dashColor, dashCooldown } from "@features/deepdelve/engine/combat";
import { GRAB_MS, GRAB_NEED } from "@features/deepdelve/engine/monsterKinds";
import { burden, encumbered, OVERLOADED } from "@features/deepdelve/engine/playerMotion";
import { dwarfPose } from "@features/deepdelve/engine/movement";
import { stretch } from "@features/deepdelve/engine/coordinates";
import { BOLT_MS } from "@features/deepdelve/engine/projectiles";
import { T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawByeshkDash, drawCleave, drawDash, glow } from "@features/deepdelve/render/effects";
import { COSMIC_FIRE } from "@features/deepdelve/domain/impacts";
import { AURA, type GearAura } from "@features/deepdelve/render/gearEffects";
import { cached, toCanvas } from "@features/deepdelve/render/sprites";
import { FLAME } from "@features/deepdelve/render/trapEffects";

const partsCache = new Map<string, ReturnType<typeof dwarfParts>>();

export const shrink = (grid: Grid, k: number): Grid =>
  Array.from({ length: Math.max(1, Math.round(grid.length * k)) }, (_, y) =>
    Array.from(
      { length: Math.max(1, Math.round(grid[0].length * k)) },
      (_, x) => grid[Math.floor(y / k)][Math.floor(x / k)],
    ),
  );

const HAND_X = 14;

const HAND_Y = 13;

const GRIP_X = 3;

const GRIP_Y = 12;

const HEAD_DX = 6;

const HEAD_DY = -9;

const PICK_REST = -0.55;

const RAISE_MS = 40;

const STRIKE_MS = 70;

const SETTLE_MS = 150;

const GEAR_ANCHORS: [GearSlot, number, number][] = [
  ["helm", 8, 2],
  ["charm", 8, 12],
  ["gauntlets", 1, 14],
  ["gauntlets", 14, 14],
  ["satchel", 11, 16],
  ["boots", 8, 19],
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

export function pickSwing(e: number, heavy: boolean, cleaving = false) {
  const raised = cleaving ? -1.85 : heavy ? -1.6 : -1.25;
  const hit = cleaving ? 1.55 : heavy ? 1.1 : 0.6;
  if (e < 0 || e >= RAISE_MS + STRIKE_MS + SETTLE_MS)
    return { active: false, off: PICK_REST, trail: false, spark: false };
  if (e < RAISE_MS) return { active: true, off: lerp(PICK_REST, raised, e / RAISE_MS), trail: false, spark: false };
  if (e < RAISE_MS + STRIKE_MS) {
    const t = (e - RAISE_MS) / STRIKE_MS;
    return {
      active: true,
      off: lerp(raised, hit, cleaving ? t * t * (3 - 2 * t) : t * t),
      trail: true,
      spark: heavy && t > 0.7,
    };
  }
  const t = (e - RAISE_MS - STRIKE_MS) / SETTLE_MS;
  return { active: true, off: lerp(hit, PICK_REST, 1 - (1 - t) ** 3), trail: false, spark: heavy && t < 0.3 };
}

export function drawDwarf(frame: RenderFrame, surface: CanvasSurface) {
  const { g, p, calm, ox, oy, pos } = frame;
  const { draw, write, ctx } = surface;
  const { tiers } = g;
  const auras: GearAura[] = [];
  const px = pos.x * T + ox;
  const feet = (pos.y + 1) * T + oy;
  if (g.asleep) {
    draw(
      cached(`pick${tiers.pickaxe}`, () => item("pickaxe", tiers.pickaxe)),
      px + 13,
      feet - 16,
    );
    draw(
      cached(`sleep${JSON.stringify(tiers)}`, () => sleeper(tiers)),
      px,
      feet - 19,
    );
  } else {
    const hurt = g.now < p.hurtUntil;
    const pose = dwarfPose(g);
    const key = `d${JSON.stringify(tiers)}`;
    let parts = partsCache.get(key);
    if (!parts) {
      parts = dwarfParts(tiers);
      partsCache.set(key, parts);
    }
    const look = (grid: Grid, name: string) => (hurt ? cached(`${key}${name}hurt`, () => tint(grid, "#ff6a5a")) : grid);
    const face = pose.glance ? -p.face : p.face;
    const bx = (face < 0 ? px - 14 : px) + pose.lean * face;
    const top = feet - 20;
    const alpha = pose.flicker ? 0.45 : 1;
    if (encumbered(g)) {
      const over = burden(g) >= OVERLOADED;
      write(
        over ? "OVERLOADED" : "ENCUMBERED",
        px + 7,
        top - 6,
        over ? "#ff6a4a" : "#ffb347",
        0.75 + 0.25 * Math.sin(g.now / 160),
        7,
      );
    }
    const recharge = (p.nextDash - g.now) / dashCooldown(g);
    const sinceReady = g.now - p.nextDash;
    if (recharge > 0 || (p.nextDash > 0 && sinceReady < 300)) {
      const bx0 = Math.round(px + 1);
      const by0 = top - 4;
      ctx.globalAlpha = recharge > 0 ? 0.9 : 1 - sinceReady / 300;
      ctx.fillStyle = "#1c1410";
      ctx.fillRect(bx0 - 1, by0 - 1, 14, 4);
      ctx.fillStyle = recharge > 0 ? "#4a7f96" : "#e8fbff";
      ctx.fillRect(bx0, by0, Math.round(12 * (1 - Math.max(0, recharge))), 2);
      ctx.globalAlpha = 1;
    }
    if (g.firebolt && !g.camp && g.now - g.nextBolt < 350) {
      const charge = Math.min(1, Math.max(0, 1 - (g.nextBolt - g.now) / BOLT_MS));
      const ready = charge >= 1;
      const since = g.now - g.nextBolt;
      const rows = Math.max(1, Math.ceil(FLAME.length * charge));
      const fx = Math.round(face < 0 ? px + 17 : px - 4);
      const fy = feet - 3;
      const hot = g.fireball;
      const cosmic = hot && g.stats.setBonus === 10;
      const pal: Record<string, string> = ready
        ? cosmic
          ? { a: COSMIC_FIRE.shadow, b: COSMIC_FIRE.flame, c: COSMIC_FIRE.core }
          : { a: hot ? "#d8301a" : "#ff6a2a", b: hot ? "#ff7a2a" : "#ffb347", c: "#fff3a0" }
        : cosmic
          ? { a: "#26264b", b: "#4a4b86", c: "#808bc7" }
          : { a: "#7a3a22", b: "#a8582a", c: "#c88a4a" };
      const sway = ready ? Math.round(Math.sin(g.now / 90)) : 0;
      if (ready && since < 250)
        glow(
          ctx,
          fx + 0.5,
          fy - 3,
          14 - since / 30,
          cosmic ? COSMIC_FIRE.rgb : hot ? [255, 80, 40] : [255, 150, 60],
          0.35,
        );
      ctx.globalAlpha = ready ? Math.max(0, 1 - since / 350) : 0.85;
      for (let r = 0; r < rows; r++) {
        const line = FLAME[FLAME.length - 1 - r];
        const dx = r >= 4 ? sway : 0;
        for (let i = 0; i < line.length; i++) {
          const c = pal[line[i]];
          if (!c) continue;
          ctx.fillStyle = c;
          ctx.fillRect(fx - Math.floor(line.length / 2) + i + dx, fy - r, 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (g.grab) {
      const grab = g.grab;
      const cx = Math.round(px + 7);
      const cy = top - 26;
      for (let i = 0; i < 5; i++) {
        const cap = (i % 2 === 0) === (grab.next === -1) ? "A" : "D";
        const now = i === 0;
        const bob = now ? Math.round(Math.abs(Math.sin(g.now / 90)) * -2) : 0;
        const kx = cx - 27 + i * 11;
        const ky = cy + bob;
        ctx.globalAlpha = now ? 1 : 0.55 - i * 0.08;
        ctx.fillStyle = "#1c1410";
        ctx.fillRect(kx - 1, ky - 1, 11, 11);
        ctx.fillStyle = now ? "#ffe066" : "#6b5a48";
        ctx.fillRect(kx, ky, 9, 9);
        ctx.fillStyle = now ? "#b8860b" : "#4a3d30";
        ctx.fillRect(kx, ky + 7, 9, 2);
        write(cap, kx + 4.5, ky + 6.5, now ? "#1c1410" : "#d9cbb5", ctx.globalAlpha, 7);
      }
      ctx.globalAlpha = 1;
      const by = cy + 13;
      ctx.fillStyle = "#1c1410";
      ctx.fillRect(cx - 28, by - 1, 56, 6);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(cx - 27, by, Math.round(54 * (grab.got / GRAB_NEED)), 2);
      ctx.fillStyle = "#ff5a4a";
      ctx.fillRect(cx - 27, by + 3, Math.round(54 * Math.max(0, (grab.until - g.now) / GRAB_MS)), 1);
      write("BREAK FREE!", cx, cy - 4, "#ff6a5a", 0.8 + 0.2 * Math.sin(g.now / 120), 7);
    }
    if (pose.dashing && !calm) {
      const setTier = g.stats.setBonus;
      const trail = dashColor(setTier);
      const from = (p.fromX + 0.5) * T + ox;
      const progress = Math.min(1, p.t / p.dur);
      if (setTier === WARD_SET) drawByeshkDash(ctx, from, px + 8, feet - 8, progress);
      else drawDash(ctx, from, px + 8, feet - 8, trail, setTier, 1 - progress * 0.55);
      const ghost = cached(`${key}ghost${trail}`, () => tint(parts.body, trail));
      for (const k of [0.66, 0.33]) {
        const gx = (p.fromX + (pos.x - p.fromX) * k) * T + ox;
        draw(ghost, face < 0 ? gx - 14 : gx, top, face < 0, 0.25 * k);
      }
    }
    const [sx, sy] = stretch(g);
    ctx.save();
    ctx.translate(px + 7, feet);
    ctx.scale(sx, sy);
    ctx.translate(-(px + 7), -feet);
    draw(look(parts.left, "l"), bx + pose.leftDx * face, top + pose.leftDy, face < 0, alpha);
    draw(look(parts.right, "r"), bx + pose.rightDx * face, top + pose.rightDy, face < 0, alpha);
    draw(look(pose.blink ? parts.blink : parts.body, pose.blink ? "k" : "b"), bx, top + pose.bodyDy, face < 0, alpha);
    const pick = cached(`pick${tiers.pickaxe}`, () => item("pickaxe", tiers.pickaxe));
    const pivotX = (face < 0 ? bx + 29 - HAND_X : bx + HAND_X) + 0.5;
    const pivotY = top + HAND_Y + pose.bodyDy;
    const dx = (g.aimPoint.x * T + ox - pivotX) * face;
    const dy = g.aimPoint.y * T + oy - pivotY;
    const aimAng = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, Math.atan2(dy, Math.max(0.1, dx))));
    const swing = pickSwing(g.now - p.swingAt, g.now - p.heavyAt < 320, p.cleaving);
    const carry =
      PICK_REST +
      pose.stride * 0.22 +
      pose.bodyDy * 0.06 +
      Math.sin(g.now / 520) * 0.04 +
      (pose.air ? -0.5 : 0) +
      (pose.dashing ? -0.9 : 0) +
      (hurt ? 0.3 : 0);
    const ang = aimAng + Math.PI / 4 + (swing.active ? swing.off : carry);
    const pickImg = hurt ? cached(`pick${tiers.pickaxe}hurt`, () => tint(pick, "#ff6a5a")) : pick;
    ctx.save();
    ctx.translate(Math.round(pivotX), Math.round(pivotY));
    ctx.scale(face, 1);
    if (swing.trail) {
      const trailColor = AURA[tiers.pickaxe]?.color ?? "#fff3d0";
      if (p.cleaving && !calm) drawCleave(ctx, ang + Math.atan2(HEAD_DY, HEAD_DX), trailColor, tiers.pickaxe);
      const blur = cached(`pick${tiers.pickaxe}blur`, () => tint(pick, trailColor));
      for (const [back, a] of [
        [0.28, 0.35],
        [0.56, 0.16],
      ]) {
        ctx.save();
        ctx.globalAlpha = a * alpha;
        ctx.rotate(aimAng + Math.PI / 4 + swing.off - back);
        ctx.drawImage(toCanvas(blur), -GRIP_X, -GRIP_Y);
        ctx.restore();
      }
    }
    ctx.globalAlpha = alpha;
    ctx.rotate(ang);
    ctx.drawImage(toCanvas(pickImg), -GRIP_X, -GRIP_Y);
    ctx.restore();
    ctx.restore();
    const hx = pivotX + face * (Math.cos(ang) * HEAD_DX - Math.sin(ang) * HEAD_DY);
    const hy = pivotY + Math.sin(ang) * HEAD_DX + Math.cos(ang) * HEAD_DY;
    if (!pose.flicker) {
      if (tiers.pickaxe >= 6) auras.push({ x: hx, y: hy, tier: tiers.pickaxe, seed: 9 });
      GEAR_ANCHORS.forEach(([slot, ax, ay], k) => {
        if (tiers[slot] >= 6)
          auras.push({ x: face < 0 ? bx + 29 - ax : bx + ax, y: top + ay + pose.bodyDy, tier: tiers[slot], seed: k });
      });
    }
    if (swing.spark) {
      ctx.fillStyle = Math.floor(g.now / 40) % 2 ? "#fff3a0" : "#ffffff";
      ctx.fillRect(Math.round(hx) - 3, Math.round(hy), 7, 1);
      ctx.fillRect(Math.round(hx), Math.round(hy) - 3, 1, 7);
    }
  }
  return { auras, feet, headX: px + 8, headY: feet - 24 };
}

export type DwarfFrame = ReturnType<typeof drawDwarf>;
