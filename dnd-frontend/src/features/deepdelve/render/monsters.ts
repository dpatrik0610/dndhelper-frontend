import { enemyPose, wormFrame } from "@features/deepdelve/art/enemyAnimation";
import { enemySprite, MAGMA_WORM_SEGMENT, wyrmSprite } from "@features/deepdelve/art/enemies";
import { tint, upscale } from "@features/deepdelve/art/pixel";
import type { Game, Monster } from "@features/deepdelve/engine/model";
import {
  BREATH_MS,
  breathCells,
  ELEMENTAL_KIND,
  exposedWormPart,
  isUndeadDuergar,
  isWyrm,
  isZombie,
  KINDS,
  LOB_WINDUP_MS,
  magmaWormParts,
  MONSTER_SCALE,
  NECROTIC_AURA_RADIUS,
  NECROTIC_AURA_TICK_MS,
  ROT_RANGE,
  throws,
  WYRM_SPIT_WINDUP,
  WYRM_W,
} from "@features/deepdelve/engine/monsterKinds";
import { drawPos } from "@features/deepdelve/engine/coordinates";
import { T } from "@features/deepdelve/engine/tiles";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { shrink } from "@features/deepdelve/render/dwarf";
import { glow, spark } from "@features/deepdelve/render/effects";
import { drawBurn, drawEnemyField, drawNecroticAura, drawStatus } from "@features/deepdelve/render/statusAuras";
import { drawEnemyFrame, enemyArt } from "@features/deepdelve/render/enemySprites";
import { cached, toCanvas } from "@features/deepdelve/render/sprites";

function drawMagmaWorm(ctx: CanvasRenderingContext2D, g: Game, m: Monster, ox: number, oy: number, now: number, calm: boolean) {
  const parts = magmaWormParts(m);
  const fade = m.leaving ? Math.max(0, 1 - (g.now - m.leaving) / 900) : 1;
  const points = parts.map((part) => {
    const pos = drawPos(part);
    return {
      x: Math.round((pos.x + 0.5) * T + ox),
      y: Math.round((pos.y + 0.5) * T + oy),
      exposed: exposedWormPart(g, pos),
    };
  });
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.beginPath();
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a.exposed || !b.exposed) continue;
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#361314";
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#cf4422";
  ctx.stroke();
  ctx.restore();

  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    const { x, y, exposed } = points[i];
    if (!exposed) {
      ctx.globalAlpha = (0.25 + 0.1 * Math.sin(now / 140 + i)) * fade;
      ctx.fillStyle = "#ff7834";
      ctx.fillRect(x - 3, y, 4, 1);
      ctx.fillRect(x + 1, y - 1, 3, 1);
      ctx.globalAlpha = 1;
      continue;
    }
    const next = parts[i === 0 ? 1 : i - 1];
    const dx = i === 0 ? part.x - next.x : next.x - part.x;
    const dy = i === 0 ? part.y - next.y : next.y - part.y;
    const base =
      i === 0
        ? cached("magmaWormHead", () => enemySprite(m.def))
        : i === parts.length - 1
          ? cached("magmaWormTail", () => shrink(MAGMA_WORM_SEGMENT, 0.8))
          : MAGMA_WORM_SEGMENT;
    const flash = g.now < m.flashUntil;
    const key = i === 0 ? "magma-worm-head" : i === parts.length - 1 ? "magma-worm-tail" : "magma-worm-body";
    const w = base[0].length;
    const h = base.length;
    const bx = -Math.floor(w / 2);
    const by = -Math.floor(h / 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    if (!drawEnemyFrame(ctx, key, wormFrame(now, i, calm), bx, by, w, h, false, fade, flash ? "#ffffff" : undefined)) {
      ctx.globalAlpha = fade;
      const sprite = flash ? cached(`magmaWormFlash${i}`, () => tint(base, "#ffffff")) : base;
      ctx.drawImage(toCanvas(sprite), bx, by);
    }
    ctx.restore();
  }
}

export function drawMonsters(frame: RenderFrame, surface: CanvasSurface) {
  const { g, ox, oy, fxNow, calm, p } = frame;
  const { ctx, draw, write } = surface;
  for (const m of g.monsters) {
    if (m.wormBody) {
      drawMagmaWorm(ctx, g, m, ox, oy, fxNow, calm);
      continue;
    }
    const mp = drawPos(m);
    if (isWyrm(m)) {
      const flap = m.awake && Math.floor(fxNow / 260) % 2 === 0;
      const base = cached(`wyrm${flap ? 1 : 0}`, () => wyrmSprite(flap));
      const flash = g.now < m.flashUntil;
      const winding = m.windupUntil > g.now;
      const spitting = m.slamAt > g.now;
      const color = flash ? "#ffffff" : winding && (calm || Math.floor(fxNow / 180) % 2) ? "#ff8a6a" : undefined;
      const left = p.x + 0.5 < mp.x + WYRM_W / 2;
      const w = base[0].length;
      const h = base.length;
      const bx = mp.x * T + ox + (WYRM_W * T - w) / 2 + (g.now < m.lungeUntil ? (left ? -4 : 4) : 0);
      const bob = m.awake ? Math.round(Math.sin(fxNow / 300) * 2) : 0;
      const by = (mp.y + 1) * T - h + oy + bob;
      const pose = enemyPose(m, g.now, fxNow, calm);
      const illustrated = drawEnemyFrame(ctx, "ashen-wyrm", pose, bx, by, w, h, left, 1, color);
      if (!illustrated) {
        draw(color ? cached(`wyrm:${flap}:${color}`, () => tint(base, color)) : base, bx, by, left);
      }
      if (spitting) {
        const charge = Math.max(0, 1 - (m.slamAt - g.now) / WYRM_SPIT_WINDUP);
        const mouthInset = illustrated ? 9 : 3;
        const mx = bx + (left ? mouthInset : w - mouthInset);
        const my = by + (illustrated ? 36 : 17);
        glow(ctx, mx, my, 10 + charge * 13, [255, 70, 22], 0.18 + charge * 0.36);
        ctx.fillStyle = "#a72518";
        spark(ctx, mx, my, 3 + Math.round(charge * 4));
        ctx.fillStyle = "#fff0a8";
        spark(ctx, mx, my, 1 + Math.round(charge * 2));
        for (let k = 0; k < 6; k++) {
          const angle = fxNow / 360 + (k * Math.PI) / 3;
          const r = 12 - charge * 6;
          ctx.fillStyle = k % 2 ? "#ff6632" : "#ffc76b";
          ctx.fillRect(Math.round(mx + Math.cos(angle) * r), Math.round(my + Math.sin(angle) * r), 2, 1);
        }
      }
      if (winding || spitting) write("!", bx + w / 2, by - 6, "#ff5a4a", 1, 11);
      if (m.awake) {
        const barW = WYRM_W * T;
        const barX = mp.x * T + ox;
        const barY = by - 14;
        write("Ashen Wyrm", barX + barW / 2, barY - 4, "#ffd77a", 1, 8);
        ctx.fillStyle = "#1a0a0a";
        ctx.fillRect(barX, barY, barW, 3);
        ctx.fillStyle = "#e0503a";
        ctx.fillRect(barX, barY, Math.max(1, Math.round((barW * m.hp) / m.maxHp)), 3);
      }
      continue;
    }
    const ek = `${m.kind}g${m.gen}${m.rare ? "r" : ""}`;
    const sprite = cached(`e${ek}`, () => {
      const big = upscale(enemySprite(m.def), MONSTER_SCALE[m.kind] ?? 1);
      return m.gen ? shrink(big, 0.7 ** m.gen) : big;
    });
    const w = sprite[0].length;
    const h = sprite.length;
    const lunge = g.now < m.lungeUntil ? (p.x < m.x ? -3 : 3) : 0;
    const bob =
      m.kind === 5 || m.kind === ELEMENTAL_KIND
        ? -4 + Math.round(Math.sin(fxNow / (m.kind === 5 ? 160 : 110)) * 2)
        : Math.floor(fxNow / 200) % 2
          ? 0
          : -1;
    const hidden = m.kind === 6 && Math.abs(m.x - p.x) > 2 ? 0.14 : 1;
    const winding = m.windupUntil > g.now;
    const fade = m.leaving ? Math.max(0, 1 - (g.now - m.leaving) / 900) : 1;
    const coil = winding ? (p.x < m.x ? 2 : -2) : 0;
    const color = winding && (calm || Math.floor(fxNow / 180) % 2)
      ? "#ff8a6a"
      : g.now < m.flashUntil ? "#ffffff" : undefined;
    const feet = (mp.y + 1) * T + oy + bob;
    const center = (mp.x + 0.5) * T + ox + lunge + coil;
    const pose = enemyPose(m, g.now, fxNow, calm);
    const art = enemyArt(m.kind, m.rare);
    const breathing = m.kind === ELEMENTAL_KIND && (winding || m.breathUntil > g.now);
    const flip = breathing ? m.breathDir > 0 : p.x > m.x;
    if (isUndeadDuergar(m) && m.hp > 0 && !m.leaving) {
      drawNecroticAura(
        ctx,
        (mp.x + 0.5) * T + ox,
        (mp.y + 0.5) * T + oy,
        NECROTIC_AURA_RADIUS * T,
        m.necroticExposureMs / NECROTIC_AURA_TICK_MS,
        fxNow,
      );
    }
    if (!drawEnemyFrame(ctx, art, pose, center - w / 2, feet - h, w, h, flip, hidden * fade, color)) {
      const fallback = color ? cached(`enemy:${ek}:${color}`, () => tint(sprite, color)) : sprite;
      draw(fallback, center - w / 2, feet - h, flip, hidden * fade);
    }
    if (hidden * fade > 0.5) {
      if (g.now < m.burnUntil && m.kind !== ELEMENTAL_KIND) drawBurn(ctx, center, feet, w, h, calm ? 0 : fxNow + m.cell);
      if (g.now < m.slowUntil) drawStatus(ctx, "slow", center, feet, fxNow);
    }
    if (throws(m) && m.throwAt > g.now && hidden * fade > 0.5) {
      const k = 1 - (m.throwAt - g.now) / LOB_WINDUP_MS;
      const side = p.x > m.x ? -1 : 1;
      const hx = Math.round(mp.x * T + ox + 8 + side * (5 - k * 2) + lunge + coil);
      const hy = Math.round((mp.y + 1) * T + oy + bob - 7 - k * 12);
      ctx.fillStyle = "#e8e0d0";
      ctx.fillRect(hx - side * 2, hy + 3, 2, Math.max(1, Math.round(4 + k * 6)));
      ctx.fillStyle = "#1a1418";
      ctx.fillRect(hx - 2, hy - 2, 5, 5);
      ctx.fillStyle = "#4a4250";
      ctx.fillRect(hx - 1, hy - 1, 2, 2);
      ctx.fillStyle = Math.floor(g.now / 70) % 2 ? "#ffd23f" : "#ff6a2a";
      ctx.fillRect(hx + 1, hy - 4, 1, 2);
    }
    if (breathing) {
      const cells = breathCells(g, m);
      const left = 1 - Math.max(0, m.breathUntil - g.now) / BREATH_MS;
      cells.forEach((i, k) => {
        const X = (i % g.W) * T + ox;
        const Y = Math.floor(i / g.W) * T + oy;
        if (winding) {
          ctx.globalAlpha = 0.25 + 0.25 * (Math.floor(g.now / 90) % 2);
          ctx.strokeStyle = "#ff6a2a";
          ctx.setLineDash([2, 2]);
          ctx.strokeRect(X + 0.5, Y + 0.5, T - 1, T - 1);
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          return;
        }
        const fl = (g.now / 40 + k * 3) | 0;
        const hgt = 10 - k * 2 + (fl % 3);
        ctx.globalAlpha = 0.9 * (1 - left * 0.6);
        ctx.fillStyle = "#c22a1a";
        ctx.fillRect(X, Y + (T - hgt) / 2, T, hgt);
        ctx.fillStyle = "#ff8a2a";
        ctx.fillRect(X, Y + (T - hgt) / 2 + 2, T, Math.max(2, hgt - 4));
        ctx.fillStyle = "#fff3a0";
        ctx.fillRect(X, Y + T / 2 - 1, T - k * 4, 2);
        ctx.fillStyle = "rgba(230,220,210,0.55)";
        for (let s = 0; s < 3; s++) ctx.fillRect(X + ((fl * 5 + s * 6) % T), Y + 3 + s * 5, 4, 1);
        ctx.globalAlpha = 1;
      });
    }
    if (m.ward > 0) {
      const cy = feet - h / 2;
      const size = Math.max(w, h) + 10 + Math.sin(fxNow / 180) * 2;
      drawEnemyField(ctx, m.ward > 1 ? "ward" : "crackedWard", center, cy, size, hidden * fade * 0.85);
    }
    if (winding && isZombie(m)) {
      const left = Math.max(0, (m.windupUntil - g.now) / KINDS[m.kind].windup);
      const size = (ROT_RANGE + 0.5) * T * 2 * (1 - left * 0.6);
      drawEnemyField(ctx, "rot", (mp.x + 0.5) * T + ox, (mp.y + 0.5) * T + oy, size, 0.8 - left * 0.45);
    }
    if (winding)
      write("!", (mp.x + 0.5) * T + ox, (mp.y + 1) * T - h + oy - 6, isZombie(m) ? "#c86aff" : "#ff5a4a", 1, 11);
    if (m.hp < m.maxHp && hidden === 1) {
      const bx = mp.x * T + ox;
      const by = (mp.y + 1) * T - h + oy - 4;
      ctx.fillStyle = "#1a0a0a";
      ctx.fillRect(bx, by, 16, 2);
      ctx.fillStyle = "#e0503a";
      ctx.fillRect(bx, by, Math.max(1, Math.round((16 * m.hp) / m.maxHp)), 2);
    }
  }
}
