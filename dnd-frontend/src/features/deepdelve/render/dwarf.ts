import { DELVER_TOOL_HAND } from "@features/deepdelve/art/delver/body";
import type { Grid } from "@features/deepdelve/art/pixel";
import { gearAuraTier, SETS } from "@features/deepdelve/domain/gear";
import { GRAB_MS, GRAB_NEED } from "@features/deepdelve/engine/monsterKinds";
import { burden, DASH_MS, encumbered, OVERLOADED } from "@features/deepdelve/engine/playerMotion";
import { dwarfPose } from "@features/deepdelve/engine/movement";
import { stretch } from "@features/deepdelve/engine/coordinates";
import { WARD_SET } from "@features/deepdelve/engine/playerEffects";
import { BOLT_MS } from "@features/deepdelve/engine/projectiles";
import { T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawDashRecharge, drawDashTrail } from "@features/deepdelve/render/dashEffects";
import { type DelverSprites, drawDelverSprite, tintDelverSprite } from "@features/deepdelve/render/delverSprites";
import { drawCleave } from "@features/deepdelve/render/effects";
import { drawGearAura } from "@features/deepdelve/render/gearAuras";
import { FINE } from "@features/deepdelve/render/sprites";
import { drawSpellCharge } from "@features/deepdelve/render/spellSprites";
import { drawStarmetalAura } from "@features/deepdelve/render/starmetalEffects";

export const shrink = (grid: Grid, k: number): Grid =>
  Array.from({ length: Math.max(1, Math.round(grid.length * k)) }, (_, y) =>
    Array.from(
      { length: Math.max(1, Math.round(grid[0].length * k)) },
      (_, x) => grid[Math.floor(y / k)][Math.floor(x / k)],
    ),
  );

const PICK_ANCHORS = { gripX: 4.5, gripY: 11.5, headX: 10.5, headY: 4.5 };

const PICK_REST = -0.55;

const RAISE_MS = 40;

const STRIKE_MS = 70;

const SETTLE_MS = 150;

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

export function drawDwarf(frame: RenderFrame, surface: CanvasSurface, delverSprites: DelverSprites) {
  const { g, p, calm, ox, oy, pos, fxNow } = frame;
  const { write, ctx } = surface;
  const { tiers } = g;
  const auraTier = gearAuraTier(g.stats.setBonus);
  const px = pos.x * T + ox;
  const feet = (pos.y + 1) * T + oy;
  const auraX = px + T / 2;
  const auraY = feet - T;
  const dashTier = !calm && !g.asleep && g.now < p.dashUntil ? p.dashTrail?.tier : undefined;
  const fold = dashTier === 10 ? Math.sin(Math.PI * Math.min(1, p.t / DASH_MS)) ** 2 : 0;
  const galaxyOpacity = 1 - fold * 0.65;
  const { parts, pick } = delverSprites(tiers);
  if (auraTier === 10) drawStarmetalAura(ctx, auraX, auraY, fxNow / 1000, galaxyOpacity);
  else if (auraTier) drawGearAura(ctx, auraTier, auraX, feet, frame);
  if (g.asleep) {
    drawDelverSprite(ctx, pick, px + 13, feet - 16);
    drawDelverSprite(ctx, parts.sleep, px, feet - parts.sleep.height / FINE);
  } else {
    const hurt = g.now < p.hurtUntil;
    const pose = dwarfPose(g);
    const tint = hurt ? "#ff6a5a" : dashTier === 7 ? "#ffc462" : undefined;
    const look = (image: HTMLCanvasElement) => (tint ? tintDelverSprite(image, tint, 0.6) : image);
    const face = pose.glance ? -p.face : p.face;
    const flip = face < 0;
    const bodyWidth = parts.body.width / FINE;
    const bodyLeft = (flip ? px + T - bodyWidth : px) + pose.lean * face;
    const bx = Math.round(bodyLeft * FINE) / FINE;
    const top = feet - parts.body.height / FINE;
    const bodyY = Math.round((top + pose.bodyDy) * FINE) / FINE;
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
    drawDashRecharge(ctx, frame, px + 7, top - 4);
    if (g.firebolt && !g.camp && g.now - g.nextBolt < 350) {
      const charge = Math.min(1, Math.max(0, 1 - (g.nextBolt - g.now) / BOLT_MS));
      const fade = 1 - Math.max(0, g.now - g.nextBolt) / 350;
      const x = Math.round(face < 0 ? px + 19 : px - 4);
      drawSpellCharge(ctx, x, feet - 11, charge, fade, fxNow, !!g.fireball, !!g.fireball && g.stats.setBonus === 10);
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
    const trailTier = drawDashTrail(ctx, frame);
    const alpha = pose.flicker ? (trailTier === 10 ? 0.85 : 0.45) : 1;
    if (trailTier === WARD_SET) {
      const ghost = tintDelverSprite(parts.body, SETS[WARD_SET].gem ?? SETS[WARD_SET].base);
      const from = p.fromX * T + ox + (flip ? T - bodyWidth : 0);
      for (const fraction of [0.66, 0.33])
        drawDelverSprite(ctx, ghost, lerp(from, bx, fraction), top, flip, 0.25 * fraction);
    }
    const [sx, sy] = stretch(g);
    ctx.save();
    ctx.translate(px + 7, feet);
    ctx.scale(sx, sy);
    ctx.translate(-(px + 7), -feet);
    drawDelverSprite(ctx, look(parts.left), bx + pose.leftDx * face, top + pose.leftDy, flip, alpha);
    drawDelverSprite(ctx, look(parts.right), bx + pose.rightDx * face, top + pose.rightDy, flip, alpha);
    drawDelverSprite(ctx, look(pose.blink ? parts.blink : parts.body), bx, bodyY, flip, alpha);
    const { x: handX, y: handY } = DELVER_TOOL_HAND;
    const pivotX = bx + (flip ? bodyWidth - handX : handX);
    const pivotY = bodyY + handY;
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
    const pickImg = look(pick);
    const { gripX, gripY, headX, headY } = PICK_ANCHORS;
    const headDx = headX - gripX;
    const headDy = headY - gripY;
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.scale(face, 1);
    if (swing.trail) {
      const trailColor = SETS[tiers.pickaxe]?.accent ?? "#fff3d0";
      if (p.cleaving && !calm) drawCleave(ctx, ang + Math.atan2(headDy, headDx), trailColor, tiers.pickaxe);
      const blur = tintDelverSprite(pick, trailColor);
      for (const [back, a] of [
        [0.28, 0.35],
        [0.56, 0.16],
      ]) {
        ctx.save();
        ctx.globalAlpha = a * alpha;
        ctx.rotate(aimAng + Math.PI / 4 + swing.off - back);
        ctx.drawImage(blur, -gripX, -gripY, blur.width / FINE, blur.height / FINE);
        ctx.restore();
      }
    }
    ctx.globalAlpha = alpha;
    ctx.rotate(ang);
    ctx.drawImage(pickImg, -gripX, -gripY, pickImg.width / FINE, pickImg.height / FINE);
    ctx.restore();
    drawDelverSprite(ctx, look(parts.hand), bx, bodyY, flip, alpha);
    ctx.restore();
    const hx = pivotX + face * (Math.cos(ang) * headDx - Math.sin(ang) * headDy);
    const hy = pivotY + Math.sin(ang) * headDx + Math.cos(ang) * headDy;
    if (swing.spark) {
      ctx.fillStyle = Math.floor(g.now / 40) % 2 ? "#fff3a0" : "#ffffff";
      ctx.fillRect(Math.round(hx) - 3, Math.round(hy), 7, 1);
      ctx.fillRect(Math.round(hx), Math.round(hy) - 3, 1, 7);
    }
  }
  return { auraTier, feet, headX: auraX, headY: feet - 24 };
}

export type DwarfFrame = ReturnType<typeof drawDwarf>;
