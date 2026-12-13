import { boltHit } from "@features/deepdelve/domain/progression";
import { damageMonster } from "@features/deepdelve/engine/combat";
import { drawPos } from "@features/deepdelve/engine/coordinates";
import { burst, impact, sayOnce, shake } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import { markSeen } from "@features/deepdelve/engine/lighting";
import type { Aim, Bolt, Game, Monster } from "@features/deepdelve/engine/model";
import {
  exposedWormPart,
  isWyrm,
  liveMonsters,
  LOB_CHIP,
  LOB_EVERY_MS,
  LOB_GRAVITY,
  LOB_MIN,
  LOB_RADIUS,
  LOB_RANGE,
  LOB_SHARE,
  LOB_WINDUP_MS,
  magmaWormParts,
  tallOf,
  WYRM_H,
  WYRM_W,
} from "@features/deepdelve/engine/monsterKinds";
import { sees } from "@features/deepdelve/engine/navigation";
import { hurt, ignitePlayer } from "@features/deepdelve/engine/playerEffects";
import { cellAt, hpOf, isOpen, minSwings, oreOf, rand, STONE, T } from "@features/deepdelve/engine/tiles";
import { COSMIC_FIRE } from "@features/deepdelve/domain/impacts";
import {
  DRAGON_FIREBALL_COOLDOWN_MS,
  dragonFireballBlast,
  STARFALL_COOLDOWN_MS,
  STARFALL_FALL_MS,
  starfallBlast,
} from "@features/deepdelve/engine/charges";

export const BOLT_MS = 2500;

export const FIREBALL_RADIUS = 2;

export function castDragonFireball(g: Game, aim: Aim = null) {
  const pet = g.petActor;
  if (g.camp || g.asleep || g.fainted || pet?.key !== "dragon" || g.now < g.nextDragonFireball) return false;
  const tx = aim ? Math.floor(aim.x) : Math.max(0, Math.min(g.W - 1, Math.floor(pet.px + pet.face * 8 + 0.5)));
  const ty = aim ? Math.floor(aim.y) : Math.max(0, Math.min(g.H - 1, Math.floor(pet.py + 0.5)));
  if (tx < 0 || ty < 0 || tx >= g.W || ty >= g.H) return false;
  const target = { x: tx + 0.5, y: ty + 0.5 };
  if (Math.abs(target.x - (pet.px + 0.5)) >= 0.3) pet.face = target.x < pet.px + 0.5 ? -1 : 1;
  const x = pet.px + 0.5 + pet.face * 0.4;
  const y = pet.py + 0.35;
  const dx = target.x - x;
  const dy = target.y - y;
  const distance = Math.hypot(dx, dy) || 1;
  const speed = 0.018;
  g.nextDragonFireball = g.now + DRAGON_FIREBALL_COOLDOWN_MS;
  g.pending.dragonFireballs.push({ i: ty * g.W + tx, after: g.pending.breaks.length });
  g.bolts.push({
    x,
    y,
    vx: (dx / distance) * speed,
    vy: (dy / distance) * speed,
    life: distance / speed,
    big: true,
    cosmic: false,
    dragon: true,
    origin: { x, y },
    target,
  });
  impact(g, x * T, y * T, "dragonFireball", 14);
  g.sfx.push("bolt");
  return true;
}

export function castStarfall(g: Game, aim: Aim = null) {
  const pet = g.petActor;
  if (g.camp || g.asleep || g.fainted || pet?.key !== "fox" || g.now < g.nextStarfall) return false;
  const tx = aim ? Math.floor(aim.x) : Math.max(0, Math.min(g.W - 1, Math.floor(pet.px + pet.face * 9 + 0.5)));
  const ty = aim ? Math.floor(aim.y) : Math.max(0, Math.min(g.H - 1, Math.floor(pet.py + 0.5)));
  if (tx < 0 || ty < 0 || tx >= g.W || ty >= g.H) return false;
  g.nextStarfall = g.now + STARFALL_COOLDOWN_MS;
  g.fallingMeteors.push({ i: ty * g.W + tx, at: g.now });
  g.sfx.push("bolt");
  return true;
}

export function stepStarfalls(g: Game) {
  const landed = g.fallingMeteors.filter((meteor) => g.now - meteor.at >= STARFALL_FALL_MS);
  if (!landed.length) return;
  g.fallingMeteors = g.fallingMeteors.filter((meteor) => g.now - meteor.at < STARFALL_FALL_MS);
  for (const meteor of landed) starfallBlast(g, meteor.i);
}

export function castBolt(g: Game, aim: Aim) {
  const p = g.player;
  if (!g.firebolt || g.camp || g.asleep || g.now < g.nextBolt) return false;
  const ox = p.x + 0.5;
  const oy = p.y - 0.4;
  const tx = aim ? aim.x : ox + p.face;
  const ty = aim ? aim.y : oy;
  const len = Math.hypot(tx - ox, ty - oy) || 1;
  const v = 0.012;
  g.nextBolt = g.now + BOLT_MS;
  if (Math.abs(tx - ox) >= 0.3) p.face = tx < ox ? -1 : 1;
  g.sfx.push("bolt");
  feat(g, "bolt");
  const big = !!g.fireball;
  const cosmic = big && g.stats.setBonus === 10;
  impact(g, ox * T, oy * T, cosmic ? "stellar" : "fire", big ? 16 : 9);
  g.bolts.push({ x: ox, y: oy, vx: ((tx - ox) / len) * v, vy: ((ty - oy) / len) * v, life: 1400, big, cosmic });
  return true;
}

const wormNearBolt = (g: Game, m: Monster, b: Bolt, radius: number) =>
  magmaWormParts(m).some((part) => {
    const pos = drawPos(part);
    return exposedWormPart(g, pos) && Math.hypot(pos.x + 0.5 - b.x, pos.y + 0.5 - b.y) <= radius;
  });

export function stepBolts(g: Game, dt: number) {
  for (const b of g.bolts) {
    b.life -= dt;
    if (b.dragon && b.life <= 0 && b.target) {
      b.x = b.target.x;
      b.y = b.target.y;
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    const cx = Math.floor(b.x);
    const cy = Math.floor(b.y);
    if (b.dragon) {
      markSeen(g, cx, cy, 1);
      if (b.life <= 0) {
        b.life = 0;
        const target = b.target ?? { x: b.x, y: b.y };
        dragonFireballBlast(g, Math.floor(target.y) * g.W + Math.floor(target.x), false);
      }
      continue;
    }
    if (rand() < 0.5)
      g.parts.push({
        x: b.x * T,
        y: b.y * T,
        vx: 0,
        vy: -0.2,
        life: 220,
        color: b.cosmic ? COSMIC_FIRE.flame : "#ff8a2a",
      });
    markSeen(g, cx, cy, 1.6);
    const foe = liveMonsters(g).find((m) => {
      if (m.wormBody) return wormNearBolt(g, m, b, 0.6);
      const mp = drawPos(m);
      if (isWyrm(m)) return b.x >= mp.x && b.x <= mp.x + WYRM_W && b.y >= mp.y + 1 - WYRM_H && b.y <= mp.y + 1;
      return Math.abs(mp.x + 0.5 - b.x) < 0.7 && b.y > mp.y + 0.7 - tallOf(m) && b.y < mp.y + 1.3;
    });
    if (foe || !isOpen(g, cx, cy)) {
      b.life = 0;
      boltImpact(g, b, foe ?? null);
    }
  }
  g.bolts = g.bolts.filter((b) => b.life > 0);
}

function boltImpact(g: Game, b: Bolt, foe: Monster | null) {
  const near = (m: Monster) => {
    if (m.wormBody) return wormNearBolt(g, m, b, FIREBALL_RADIUS);
    const mp = drawPos(m);
    return Math.hypot(mp.x + 0.5 - b.x, mp.y + 0.5 - b.y) <= FIREBALL_RADIUS;
  };
  const targets = b.big ? liveMonsters(g).filter(near) : foe ? [foe] : [];
  impact(g, b.x * T, b.y * T, b.cosmic ? "singularity" : b.big ? "fireball" : "fire", b.big ? FIREBALL_RADIUS * T : 13);
  if (b.big) {
    burst(g, b.x * T, b.y * T, b.cosmic ? COSMIC_FIRE.flame : "#ff5a2a", 36, 4);
    burst(g, b.x * T, b.y * T, b.cosmic ? COSMIC_FIRE.core : "#ffe066", 18, 2.4);
    shake(g, 3, 200);
    g.sfx.push("smash");
    if (targets.length >= 3) feat(g, "fireballTrio");
  } else burst(g, b.x * T, b.y * T, foe ? "#ffb347" : "#ff8a2a", foe ? 16 : 10, foe ? 2.2 : 1.6);
  for (const m of targets) {
    const crit = rand() < g.stats.critZone;
    damageMonster(g, m, boltHit(g.stats, b.big, crit), crit, null, "fire");
    if (g.stats.setBonus === 7 && m.hp > 0) {
      m.burnUntil = g.now + 3000;
      m.nextBurn = g.now + 600;
    }
  }
}

export function skeletonThrow(g: Game, m: Monster) {
  const p = g.player;
  if (m.throwAt) {
    if (g.now < m.throwAt) return true;
    m.throwAt = 0;
    m.lungeUntil = g.now + 160;
    const ox = m.x + 0.5 + (p.x < m.x ? -0.3 : 0.3);
    const oy = m.y - 0.6;
    const tx = p.x + 0.5;
    const ty = p.y + 0.9;
    const t = 450 + Math.hypot(tx - ox, ty - oy) * 70;
    g.lobs.push({
      x: ox,
      y: oy,
      vx: (tx - ox) / t,
      vy: (ty - oy - 0.5 * LOB_GRAVITY * t * t) / t,
      life: 3000,
      dmg: Math.round(m.dmg * LOB_SHARE),
    });
    g.sfx.push("dash");
    return true;
  }
  if (g.now < m.nextThrow || g.asleep) return false;
  const d = Math.hypot(p.x - m.x, p.y - m.y);
  if (d < LOB_MIN || d > LOB_RANGE || !sees(g, m.x + 0.5, m.y + 0.3, p.x + 0.5, p.y - 0.5)) return false;
  m.lost = 0;
  m.throwAt = g.now + LOB_WINDUP_MS;
  m.nextThrow = g.now + LOB_EVERY_MS * (0.85 + rand() * 0.3);
  sayOnce(
    g,
    "lob",
    "Skeleton miners carry blasting powder. Watch for the bomb in its hand and get clear of where it lands.",
    "#ffb347",
  );
  return true;
}

function chipAround(g: Game, bx: number, by: number) {
  for (let y = Math.floor(by - LOB_RADIUS); y <= Math.floor(by + LOB_RADIUS); y++)
    for (let x = Math.floor(bx - LOB_RADIUS); x <= Math.floor(bx + LOB_RADIUS); x++) {
      if (Math.hypot(x + 0.5 - bx, y + 0.5 - by) > LOB_RADIUS) continue;
      const c = cellAt(g, x, y);
      if (c !== STONE && oreOf(c) < 0) continue;
      const i = y * g.W + x;
      const hp = hpOf(g, c);
      const e = g.dmg.get(i) ?? { d: 0, s: 0, c: 0, t: 0 };
      const cap = Math.ceil(hp / minSwings(c, g.tiers.pickaxe, g.depth));
      e.d = Math.min(hp - 1, e.d + Math.min(g.stats.power, cap) * LOB_CHIP);
      e.s++;
      e.t = g.now;
      g.dmg.set(i, e);
      burst(g, (x + 0.5) * T, (y + 0.5) * T, "#d6d0c4", 3);
    }
}

export function stepLobs(g: Game, dt: number) {
  if (!g.lobs.length) return;
  const p = g.player;
  for (const b of g.lobs) {
    b.life -= dt;
    b.vy += LOB_GRAVITY * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (rand() < 0.4)
      g.parts.push({
        x: b.x * T,
        y: (b.y - 0.25) * T,
        vx: 0,
        vy: -0.15,
        life: 200,
        color: rand() < 0.5 ? "#ffd23f" : "#ff8a2a",
      });
    markSeen(g, Math.floor(b.x), Math.floor(b.y), 1.2);
    if (isOpen(g, Math.floor(b.x), Math.floor(b.y)) && b.life > 0) continue;
    b.life = 0;
    const bx = b.x * T;
    const by = b.y * T;
    impact(g, bx, by, "bomb", LOB_RADIUS * T);
    for (const color of ["#fff3a0", "#ff8a2a", "#5a5060"]) burst(g, bx, by, color, 14, 2);
    shake(g, 3, 200);
    g.sfx.push("smash");
    chipAround(g, b.x, b.y);
    if (Math.hypot(p.x + 0.5 - b.x, p.y - 0.5 - b.y) <= LOB_RADIUS + 0.5) hurt(g, b.dmg, "#ffb347", "fire");
    else feat(g, "sidestep");
  }
  g.lobs = g.lobs.filter((b) => b.life > 0);
}

export function stepSpits(g: Game, dt: number) {
  if (!g.spits.length) return;
  const p = g.player;
  for (const s of g.spits) {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (rand() < 0.7)
      g.parts.push({
        x: s.x * T,
        y: s.y * T,
        vx: 0,
        vy: -0.25,
        life: 260,
        color: rand() < 0.5 ? "#ff5a2a" : "#ffb347",
      });
    markSeen(g, Math.floor(s.x), Math.floor(s.y), 1.8);
    if (Math.abs(s.x - (p.x + 0.5)) < 0.55 && s.y > p.y - 1.9 && s.y < p.y + 1) {
      s.life = 0;
      const before = p.hp;
      hurt(g, s.dmg, "#ff8a2a", "fire");
      if (p.hp < before) {
        ignitePlayer(g, 3000);
        if (p.hp > 0) feat(g, "dragonBreath");
      }
      burst(g, s.x * T, s.y * T, "#ff8a2a", 16, 2.2);
      impact(g, s.x * T, s.y * T, "fire", 18);
      continue;
    }
    if (!isOpen(g, Math.floor(s.x), Math.floor(s.y))) {
      s.life = 0;
      burst(g, s.x * T, s.y * T, "#ff8a2a", 12, 1.8);
      impact(g, s.x * T, s.y * T, "fire", 13);
    }
  }
  g.spits = g.spits.filter((s) => s.life > 0);
}
