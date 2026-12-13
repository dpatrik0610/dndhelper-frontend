import { damageMonster } from "@features/deepdelve/engine/combat";
import { burst, impact, say, sayOnce, shake, tell } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import { markSeen } from "@features/deepdelve/engine/lighting";
import { breakCell } from "@features/deepdelve/engine/mining";
import type { Game } from "@features/deepdelve/engine/model";
import { cellsOf, ELEMENTAL_KIND, isWyrm, liveMonsters } from "@features/deepdelve/engine/monsterKinds";
import { hurt, warded } from "@features/deepdelve/engine/playerEffects";
import {
  BEDROCK,
  bombHitsOf,
  isOpen,
  MIMIC,
  OPEN,
  oreOf,
  ORE0,
  rand,
  SEAL,
  STONE,
  T,
} from "@features/deepdelve/engine/tiles";

export const BOMB_RADIUS = 7;

export const BOMB_FUSE_MS = 2000;

export const BOMB_SELF_DMG = 200;

export const DRAGON_FIREBALL_COOLDOWN_MS = 60_000;
export const STARFALL_COOLDOWN_MS = 90_000;
export const STARFALL_RADIUS = 15;
export const STARFALL_FALL_MS = 650;

const BOMB_HIT = 8;

export const SHOCK_RADIUS = 2.5;

export const SHOCK_DMG = 2;

export const RAD_RADIUS = 2.5;

export const RAD_DMG = 0.05;

export const RAD_MAX = 5;

const RAD_TICK_MS = 1000;

export const WARD_RADIUS = 2.5;

export const WARD_DMG = 0.6;

export const WARD_TICK_MS = 1000;

export const bombCell = (g: Game) => {
  const h = g.hover;
  if (!h || g.camp) return -1;
  const x = Math.floor(h.x);
  const y = Math.floor(h.y);
  const i = y * g.W + x;
  return isOpen(g, x, y) && g.seen[i] && !g.fuses.some((f) => f.i === i) ? i : -1;
};

export function bombKey(g: Game) {
  if (g.camp || g.fainted || g.asleep) return;
  if (!g.bombArmed) {
    if ((g.bombs ?? 0) <= 0) return sayOnce(g, "nobomb", "No bombs left. Try Moss or Sister Maren.", "#ff8a6a");
    g.bombArmed = true;
    sayOnce(g, "bombAim", "Point at an open spot and press B again to light it. Esc puts it away.", "#ffb347");
    return;
  }
  const i = bombCell(g);
  if (i < 0) return void tell(g, "Can't set it there.", "#ff8a6a");
  g.bombArmed = false;
  g.bombs = (g.bombs ?? 1) - 1;
  g.fuses.push({ i, at: g.now + BOMB_FUSE_MS });
  g.sfx.push("torch");
  feat(g, "bomb");
}

const inBlast = (dx: number, dy: number) => dx * dx + dy * dy <= BOMB_RADIUS * BOMB_RADIUS;

export function dragonFireballBlast(g: Game, at: number, record = true) {
  if (g.petActor?.key !== "dragon" || at < 0 || at >= g.map.length) return false;
  const cx = at % g.W;
  const cy = Math.floor(at / g.W);
  if (record) g.pending.dragonFireballs.push({ i: at, after: g.pending.breaks.length });
  for (let y = Math.max(0, cy - BOMB_RADIUS); y <= Math.min(g.H - 1, cy + BOMB_RADIUS); y++)
    for (let x = Math.max(0, cx - BOMB_RADIUS); x <= Math.min(g.W - 1, cx + BOMB_RADIUS); x++) {
      if (!inBlast(x - cx, y - cy)) continue;
      const i = y * g.W + x;
      if (g.map[i] === STONE || oreOf(g.map[i]) >= 0) breakCell(g, i, null);
    }
  markSeen(g, cx, cy, BOMB_RADIUS + 1);
  for (const m of liveMonsters(g))
    if (cellsOf(m).some(([x, y]) => inBlast(x - cx, y - cy))) {
      damageMonster(g, m, Math.round(g.stats.power * 20), false, "Baby Dragon", "fire");
      if (!isWyrm(m) && m.kind !== ELEMENTAL_KIND) {
        m.burnUntil = g.now + 4000;
        m.nextBurn = g.now + 600;
      }
    }
  const px = (cx + 0.5) * T;
  const py = (cy + 0.5) * T;
  impact(g, px, py, "dragonFireball", BOMB_RADIUS * T);
  burst(g, px, py, "#58aaff", 50, 4.2);
  burst(g, px, py, "#d8f6ff", 28, 2.8);
  shake(g, 6, 400);
  g.sfx.push("smash");
  return true;
}

export function starfallBlast(g: Game, at: number) {
  if (g.petActor?.key !== "fox" || at < 0 || at >= g.map.length) return false;
  g.pending.starfallMeteors.push({ i: at, after: g.pending.breaks.length });
  const cx = at % g.W;
  const cy = Math.floor(at / g.W);
  for (let y = Math.max(0, cy - STARFALL_RADIUS); y <= Math.min(g.H - 1, cy + STARFALL_RADIUS); y++)
    for (let x = Math.max(0, cx - STARFALL_RADIUS); x <= Math.min(g.W - 1, cx + STARFALL_RADIUS); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > STARFALL_RADIUS ** 2) continue;
      const i = y * g.W + x;
      if (g.map[i] === STONE || oreOf(g.map[i]) >= 0) breakCell(g, i, null);
    }
  markSeen(g, cx, cy, STARFALL_RADIUS + 1);
  for (const m of liveMonsters(g)) {
    if (!cellsOf(m).some(([x, y]) => (x - cx) ** 2 + (y - cy) ** 2 <= STARFALL_RADIUS ** 2)) continue;
    damageMonster(g, m, Math.max(m.hp, m.maxHp) * 100, true, null);
  }
  const px = (cx + 0.5) * T;
  const py = (cy + 0.5) * T;
  impact(g, px, py, "starfall", STARFALL_RADIUS * T);
  burst(g, px, py, "#ff9b48", 70, 5);
  burst(g, px, py, "#fff3b0", 36, 3.2);
  shake(g, 9, 520);
  g.sfx.push("smash");
  return true;
}

function explode(g: Game, at: number) {
  const cx = at % g.W;
  const cy = Math.floor(at / g.W);
  g.pending.bombs.push({ i: at, after: g.pending.breaks.length });
  for (let y = Math.max(0, cy - BOMB_RADIUS); y <= Math.min(g.H - 1, cy + BOMB_RADIUS); y++)
    for (let x = Math.max(0, cx - BOMB_RADIUS); x <= Math.min(g.W - 1, cx + BOMB_RADIUS); x++) {
      if (!inBlast(x - cx, y - cy)) continue;
      const i = y * g.W + x;
      const c = g.map[i];
      if (c === OPEN || c === BEDROCK || c === SEAL || c === MIMIC) continue;
      const required = bombHitsOf(g, c);
      const hits = (g.oreBlasts.get(i) ?? 0) + 1;
      if (hits < required) {
        g.oreBlasts.set(i, hits);
        burst(g, (x + 0.5) * T, (y + 0.5) * T, "#ffb347", 4);
        sayOnce(g, "blast-resistant", `Deep ore needs ${required} blasts to shatter. A pickaxe still works.`);
        continue;
      }
      breakCell(g, i, null);
    }
  markSeen(g, cx, cy, BOMB_RADIUS + 1);
  for (const m of liveMonsters(g))
    if (cellsOf(m).some(([x, y]) => inBlast(x - cx, y - cy)))
      damageMonster(
        g,
        m,
        Math.round(g.stats.power * BOMB_HIT),
        false,
        null,
        !isWyrm(m) && m.kind !== ELEMENTAL_KIND ? "fire" : "physical",
      );
  const p = g.player;
  if (inBlast(p.x - cx, p.y - cy) || inBlast(p.x - cx, p.y - 1 - cy)) {
    const hp = p.hp;
    hurt(g, BOMB_SELF_DMG, "#ff8a2a", "fire");
    if (p.hp > 0 && p.hp < hp) feat(g, "ownBlast");
  }
  const px = (cx + 0.5) * T;
  const py = (cy + 0.5) * T;
  impact(g, px, py, "bomb", BOMB_RADIUS * T);
  for (const color of ["#fff3a0", "#ff8a2a", "#c22a1a", "#5a5060"]) burst(g, px, py, color, 30, 3.2);
  say(g, px, py - 12, "BOOM!", "#ffb347", 1200);
  shake(g, 7, 450);
  g.sfx.push("smash", "seal");
  feat(g, "bombBlast");
}

function discharge(g: Game, at: number) {
  const cx = at % g.W;
  const cy = Math.floor(at / g.W);
  const near = (x: number, y: number) => Math.hypot(x - cx, y - cy) <= SHOCK_RADIUS;
  for (const m of liveMonsters(g))
    if (cellsOf(m).some(([x, y]) => near(x, y))) damageMonster(g, m, Math.round(g.stats.power * 3), false, null);
  const p = g.player;
  if (near(p.x, p.y) || near(p.x, p.y - 1)) {
    hurt(g, g.info.monsterDamage * SHOCK_DMG, "#bfe6ff");
    sayOnce(
      g,
      "shock",
      "Hizagkuur stores lightning and lets it all go when it breaks. Back off, or bomb it from afar.",
      "#bfe6ff",
    );
    feat(g, "shocked");
  }
  const px = (cx + 0.5) * T;
  const py = (cy + 0.5) * T;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const v = (SHOCK_RADIUS * T) / 260;
    g.parts.push({
      x: px,
      y: py,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 260,
      color: k % 2 ? "#bfe6ff" : "#ffffff",
    });
  }
  for (const color of ["#ffffff", "#bfe6ff", "#c07a3a"]) burst(g, px, py, color, 16, 2.6);
  impact(g, px, py, "ward", SHOCK_RADIUS * T);
  say(g, px, py - 10, "CRACK!", "#bfe6ff", 900);
  shake(g, 4, 260);
  g.sfx.push("smash");
}

export function stepCharges(g: Game) {
  if (!g.charges.length) return;
  for (const c of g.charges)
    if (rand() < 0.5)
      g.parts.push({
        x: ((c.i % g.W) + rand()) * T,
        y: (Math.floor(c.i / g.W) + rand()) * T,
        vx: (rand() - 0.5) * 1.6,
        vy: (rand() - 0.5) * 1.6,
        life: 140,
        color: rand() < 0.5 ? "#ffffff" : "#bfe6ff",
      });
  const due = g.charges.filter((c) => g.now >= c.at);
  if (!due.length) return;
  g.charges = g.charges.filter((c) => g.now < c.at);
  for (const c of due) discharge(g, c.i);
}

export function radiationAt(g: Game, x: number, y: number) {
  if (g.camp || g.glowOre === undefined || g.glowOre < 0) return 0;
  const r = Math.ceil(RAD_RADIUS);
  const cy = y - 0.5;
  let n = 0;
  for (let yy = Math.max(0, Math.floor(cy) - r); yy <= Math.min(g.H - 1, Math.ceil(cy) + r); yy++)
    for (let xx = Math.max(0, x - r); xx <= Math.min(g.W - 1, x + r); xx++)
      if (g.map[yy * g.W + xx] === ORE0 + g.glowOre && Math.hypot(xx - x, yy - cy) <= RAD_RADIUS) n++;
  return Math.min(n, RAD_MAX);
}

export function stepWard(g: Game) {
  if (!warded(g) || g.asleep || g.now < g.nextWard) return;
  const p = g.player;
  const near = liveMonsters(g).filter((m) =>
    cellsOf(m).some(([x, y]) => Math.hypot(x - p.x, y - (p.y - 0.5)) <= WARD_RADIUS),
  );
  if (!near.length) return;
  g.nextWard = g.now + WARD_TICK_MS;
  impact(g, (p.x + 0.5) * T, p.y * T, "byeshkPulse", WARD_RADIUS * T);
  for (const m of near) {
    burst(g, (m.x + 0.5) * T, m.y * T, "#c27aff", 6, 1.2);
    damageMonster(g, m, Math.round(g.stats.power * WARD_DMG), false, null);
  }
}

export function stepRadiation(g: Game) {
  if (g.asleep || g.now < g.nextRad || warded(g)) return;
  const p = g.player;
  const n = radiationAt(g, p.x, p.y);
  if (!n) return;
  g.nextRad = g.now + RAD_TICK_MS;
  hurt(g, g.info.monsterDamage * RAD_DMG * n, "#c27aff");
  sayOnce(g, "rad", "Byeshk radiates! It hurts to stand near. A bomb works it from a safe distance.", "#c27aff");
}

export function stepFuses(g: Game) {
  if (!g.fuses.length) return;
  const due = g.fuses.filter((f) => g.now >= f.at);
  if (!due.length) return;
  g.fuses = g.fuses.filter((f) => g.now < f.at);
  for (const f of due) explode(g, f.i);
}
