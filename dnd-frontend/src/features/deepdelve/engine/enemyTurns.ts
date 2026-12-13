import { stepElemental, stepWyrm } from "@features/deepdelve/engine/bosses";
import { damageMonster, shove } from "@features/deepdelve/engine/combat";
import { drawPos, FALL_MS, playerPos, tweenTo } from "@features/deepdelve/engine/coordinates";
import { burst, say, sayOnce, shake } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import { withinTorchRange } from "@features/deepdelve/engine/lighting";
import type { Game, Monster, Player, Tween } from "@features/deepdelve/engine/model";
import {
  CARDINAL_STEPS,
  CUBE_KIND,
  DUERGAR_LIFESTEAL,
  ELEMENTAL_KIND,
  ENGULF_GRACE_MS,
  ENGULF_MS,
  exposedWormPart,
  GOLEM_KIND,
  isUndeadDuergar,
  isWyrm,
  isZombie,
  KINDS,
  KOBOLD_KIND,
  MAGMA_WORM_BURN_MS,
  MAGMA_WORM_RANGE,
  MIMIC_KIND,
  NECROTIC_AURA_COLOR,
  NECROTIC_AURA_RADIUS,
  NECROTIC_AURA_TICK_MS,
  occupies,
  POISON_MS,
  POISON_TICK_MS,
  reaches,
  ROT_RANGE,
  SALAMANDER_KIND,
  SALAMANDER_TRAIL_MS,
  SKELETON_KIND,
  SKITTER_CHANCE,
  SKITTER_KIND,
  SLAM_EVERY_MS,
  SLAM_RANGE,
  SLAM_WINDUP_MS,
  throws,
  touches,
  wormCanEnter,
} from "@features/deepdelve/engine/monsterKinds";
import { FLIERS, route, sees, supported } from "@features/deepdelve/engine/navigation";
import { hurt, ignitePlayer, startGrab } from "@features/deepdelve/engine/playerEffects";
import { skeletonThrow } from "@features/deepdelve/engine/projectiles";
import { unlit } from "@features/deepdelve/engine/spawning";
import { BEDROCK, cellAt, isOpen, MIMIC, OPEN, rand, T } from "@features/deepdelve/engine/tiles";

const HOLY_TORCH_TICK_MS = 1000;

const HOLY_TORCH_DAMAGE = 0.08;

const NECROTIC_AURA_DAMAGE_SHARE = 0.4;

const inReach = (p: Pick<Player, "x" | "y">, m: Monster) =>
  isZombie(m)
    ? Math.abs(m.x - p.x) <= ROT_RANGE && Math.abs(m.y - (p.y - 0.5)) <= ROT_RANGE + 0.5
    : touches(p, m.x, m.y);

const targetOf = (g: Game, m: Monster) =>
  g.now < m.tauntedUntil && g.petActor ? { x: Math.round(g.petActor.px), y: Math.round(g.petActor.py) } : g.player;

function rot(g: Game, m: Monster) {
  const cx = (m.x + 0.5) * T;
  const cy = (m.y + 0.5) * T;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    g.parts.push({
      x: cx,
      y: cy,
      vx: Math.cos(a) * 1.4,
      vy: Math.sin(a) * 1.4,
      life: 420,
      color: k % 2 ? "#c86aff" : "#7ee05a",
    });
  }
  say(g, cx, m.y * T - 10, "Necrotic burst!", "#c86aff", 800);
}

function hopBack(g: Game, m: Monster) {
  const dir = Math.sign(m.x - g.player.x) || 1;
  if (!isOpen(g, m.x + dir, m.y) || !supported(g, m.x + dir, m.y)) return;
  tweenTo(m, m.x + dir, m.y, 160);
  m.nextMove = g.now + 700;
  say(g, (m.x + 0.5) * T, m.y * T - 4, "hehe!", "#e0a060", 600);
}

export const inSlam = (g: Game, m: Monster) => {
  const p = g.player;
  return Math.abs(p.x - m.x) <= SLAM_RANGE && Math.abs(p.y - m.y) <= 1 && supported(g, p.x, p.y);
};

function golemSlam(g: Game, m: Monster) {
  const p = g.player;
  if (m.slamAt && g.now >= m.slamAt) {
    m.slamAt = 0;
    m.nextSlam = g.now + SLAM_EVERY_MS;
    m.nextHit = g.now + 900;
    shake(g, 4, 320);
    g.sfx.push("break");
    for (let dx = -SLAM_RANGE; dx <= SLAM_RANGE; dx++) burst(g, (m.x + dx + 0.5) * T, (m.y + 1) * T, "#9db6ff", 5, 1.8);
    if (inSlam(g, m)) hurt(g, m.dmg * 0.8, "#9db6ff");
    else if (Math.abs(p.x - m.x) <= SLAM_RANGE) feat(g, "sidestep");
    return true;
  }
  if (m.slamAt) return true;
  if (g.now < m.nextSlam || !supported(g, m.x, m.y)) return false;
  if (Math.abs(p.x - m.x) > SLAM_RANGE || Math.abs(p.y - m.y) > 1) return false;
  m.slamAt = g.now + SLAM_WINDUP_MS;
  say(g, (m.x + 0.5) * T, m.y * T - 6, "RUMBLE", "#9db6ff", SLAM_WINDUP_MS);
  sayOnce(g, "slam", "The golem raises its fists. Jump, or stagger it!", "#9db6ff");
  return true;
}

export function stepEmbers(g: Game) {
  if (!g.embers.size) return;
  const p = g.player;
  for (const [i, until] of g.embers) if (g.now >= until) g.embers.delete(i);
  if (g.embers.has(p.y * g.W + p.x) && supported(g, p.x, p.y) && ignitePlayer(g, 1500)) {
    sayOnce(g, "embers", "Salamanders leave burning embers where they crawl.", "#ff8a2a");
  }
}

function stepHolyTorch(g: Game, m: Monster, dt: number) {
  if (!g.holyTorches.size || (m.kind !== SKELETON_KIND && !isUndeadDuergar(m))) return;
  const { x, y } = drawPos(m);
  for (const t of g.holyTorches) {
    if (!withinTorchRange(g, t, x, y)) continue;
    m.holyExposureMs += dt;
    if (m.holyExposureMs >= HOLY_TORCH_TICK_MS) {
      const ticks = Math.floor(m.holyExposureMs / HOLY_TORCH_TICK_MS);
      m.holyExposureMs -= ticks * HOLY_TORCH_TICK_MS;
      damageMonster(g, m, m.maxHp * HOLY_TORCH_DAMAGE * ticks, false, null, "holy");
    }
    break;
  }
}

function stepNecroticAura(g: Game, m: Monster, dt: number) {
  const p = g.player;
  if (p.hp <= 0) return;
  const source = drawPos(m);
  const target = playerPos(g);
  const dx = target.x - source.x;
  const dy = target.y - source.y - 0.5;
  if (
    dx * dx + dy * dy > NECROTIC_AURA_RADIUS ** 2 ||
    !sees(g, source.x + 0.5, source.y + 0.5, target.x + 0.5, target.y)
  ) {
    m.necroticExposureMs = 0;
    return;
  }
  m.necroticExposureMs += dt;
  if (m.necroticExposureMs < NECROTIC_AURA_TICK_MS) return;
  m.necroticExposureMs %= NECROTIC_AURA_TICK_MS;
  const before = p.hp;
  hurt(g, m.dmg * NECROTIC_AURA_DAMAGE_SHARE, NECROTIC_AURA_COLOR);
  const healed = Math.min(m.maxHp - m.hp, (before - p.hp) * DUERGAR_LIFESTEAL);
  if (healed <= 0) return;
  m.hp += healed;
  say(g, (source.x + 0.5) * T, source.y * T - 8, `+${Math.round(healed)}`, NECROTIC_AURA_COLOR, 800);
}

function stepMagmaWorm(g: Game, m: Monster, body: Tween[], dt: number) {
  for (const part of body) part.t += dt;
  const p = g.player;
  const parts = [m, ...body];
  if (parts.every(({ x, y }) => Math.hypot(x - p.x, y - p.y) > MAGMA_WORM_RANGE && unlit(g, x, y))) {
    m.leaving = g.now;
    return;
  }
  if (g.now >= p.invulnUntil) {
    const { x, y } = playerPos(g);
    if (
      parts.some((part) => {
        const pos = drawPos(part);
        return Math.abs(pos.x - x) < 0.6 && pos.y > y - 1.6 && pos.y < y + 0.6 && exposedWormPart(g, pos);
      })
    ) {
      ignitePlayer(g, MAGMA_WORM_BURN_MS);
      sayOnce(g, "magmaWorm", "A Magma Worm! Stay clear of its glowing body as it passes.", "#ff8a2a");
    }
  }
  if (g.now < m.nextMove || g.now < m.stunUntil || m.t < m.dur) return;
  m.nextMove = g.now + m.moveMs * (g.now < m.slowUntil ? 2 : 1);
  const aheadX = 2 * m.x - body[0].x;
  const aheadY = 2 * m.y - body[0].y;
  const [neck] = body;
  const steps = CARDINAL_STEPS.map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).filter(
    ({ x, y }) => wormCanEnter(g, x, y) && (x !== neck.x || y !== neck.y),
  );
  const clearSteps = steps.filter(({ x, y }) => !body.some((part) => part.x === x && part.y === y));
  const choices = clearSteps.length ? clearSteps : steps;
  const straight = choices.find(({ x, y }) => x === aheadX && y === aheadY);
  const next = straight && rand() < 0.8 ? straight : choices[Math.floor(rand() * choices.length)];
  if (!next) return;
  const duration = m.moveMs * 0.9;
  for (let i = parts.length - 1; i > 0; i--) tweenTo(parts[i], parts[i - 1].x, parts[i - 1].y, duration);
  tweenTo(m, next.x, next.y, duration);
}

function finishMelee(g: Game, m: Monster) {
  const p = g.player;
  const target = targetOf(g, m);
  m.windupUntil = 0;
  m.nextHit = g.now + 1100;
  m.lungeUntil = g.now + 180;
  if (isZombie(m)) rot(g, m);
  if (target !== p) {
    if (inReach(target, m)) say(g, (m.x + 0.5) * T, m.y * T, "Taunted!", "#ff8a2a", 500);
    else say(g, (m.x + 0.5) * T, m.y * T, "miss", "#a59c8e", 500);
  } else if (reaches(p, m) && !m.dmg) shove(g, m);
  else if (inReach(p, m)) {
    const before = p.hp;
    hurt(g, m.dmg, isZombie(m) || isUndeadDuergar(m) ? "#c86aff" : undefined);
    if (p.hp < before && m.kind === 3 && m.rare) {
      if (g.now >= p.poisonUntil) say(g, (p.x + 0.5) * T, (p.y - 2) * T, "Poisoned!", "#9ae05a", 900);
      p.poisonUntil = g.now + POISON_MS;
      p.nextPoison = Math.max(p.nextPoison, g.now + POISON_TICK_MS);
    } else if (p.hp < before && m.kind === 3) p.slowUntil = g.now + 3000;
    if (p.hp < before && m.kind === SALAMANDER_KIND) ignitePlayer(g, 3000);
    if (p.hp < before && m.kind === CUBE_KIND && g.now > p.rootUntil + ENGULF_GRACE_MS) {
      p.rootUntil = g.now + ENGULF_MS;
      say(g, (p.x + 0.5) * T, (p.y - 2) * T, "Engulfed!", "#9be07a", ENGULF_MS);
    }
    if (m.kind === KOBOLD_KIND) hopBack(g, m);
    if (p.hp > 0 && m.kind === MIMIC_KIND && !m.grappled && !g.grab) startGrab(g, m);
  } else {
    say(g, (m.x + 0.5) * T, m.y * T, "miss", "#a59c8e", 500);
    feat(g, "sidestep");
  }
}

function moveEnemy(g: Game, m: Monster, fly: boolean) {
  const p = g.player;
  if (g.now < m.nextMove) return;
  m.nextMove = g.now + m.moveMs * (g.now < m.slowUntil ? 2 : 1);
  if (KINDS[m.kind].tunnel) {
    const occupied = (x: number, y: number) => g.monsters.some((o) => o !== m && occupies(o, x, y));
    const dx = Math.sign(p.x - m.x);
    const dy = Math.sign(p.y - 1 - m.y);
    const [nx, ny] = Math.abs(p.x - m.x) >= Math.abs(p.y - m.y) && dx ? [m.x + dx, m.y] : [m.x, m.y + (dy || dx)];
    if (cellAt(g, nx, ny) !== BEDROCK && !occupied(nx, ny)) tweenTo(m, nx, ny, m.moveMs * 0.9);
    return;
  }
  let next = route(g, m, fly, targetOf(g, m));
  if (next >= 0 && (m.kind === SKITTER_KIND || m.kind === ELEMENTAL_KIND) && rand() < SKITTER_CHANCE) {
    const dir = (next % g.W) - m.x || (rand() < 0.5 ? -1 : 1);
    if (isOpen(g, m.x - dir, m.y)) next = m.y * g.W + m.x - dir;
  }
  if (next >= 0) {
    m.lost = 0;
    if (m.kind === SALAMANDER_KIND) g.embers.set(m.y * g.W + m.x, g.now + SALAMANDER_TRAIL_MS);
    const nx = next % g.W;
    const ny = Math.floor(next / g.W);
    tweenTo(m, nx, ny, ny > m.y && !fly && !g.ladders.has(m.y * g.W + m.x) ? FALL_MS : m.moveMs * 0.9);
    return;
  }
  if (!m.lost) m.lost = g.now;
  else if (g.now - m.lost > 10_000 && unlit(g, m.x, m.y)) m.leaving = g.now;
}

export function stepMonsters(g: Game, dt: number) {
  const p = g.player;
  for (const m of g.monsters) {
    m.t += dt;
    if (m.leaving) continue;
    if (g.now < m.burnUntil && g.now >= m.nextBurn && m.hp > 0) {
      m.nextBurn = g.now + 600;
      burst(g, (m.x + 0.5) * T, (m.y + 0.5) * T, "#ff8a2a", 5, 1.2);
      damageMonster(g, m, Math.max(1, Math.round(g.stats.power * 0.4)), false, null, "fire");
    }
    if (m.hp <= 0) continue;
    stepHolyTorch(g, m, dt);
    if (m.hp <= 0) continue;
    if (isWyrm(m)) {
      if (g.now >= m.stunUntil) stepWyrm(g, m);
      continue;
    }
    if (g.asleep) {
      m.leaving = g.now;
      continue;
    }
    if (isUndeadDuergar(m)) {
      stepNecroticAura(g, m, dt);
      if (g.fainted) break;
    }
    if (m.wormBody) {
      stepMagmaWorm(g, m, m.wormBody, dt);
      continue;
    }
    if (m.t < m.dur) continue;
    const spec = KINDS[m.kind];
    const fly = FLIERS.has(m.kind);
    if (!spec.tunnel && !fly && !supported(g, m.x, m.y)) {
      tweenTo(m, m.x, m.y + 1, FALL_MS);
      continue;
    }
    if (g.grab?.m === m) continue;
    if (m.kind === ELEMENTAL_KIND && rand() < 0.12)
      g.parts.push({
        x: (m.x + 0.2 + rand() * 0.6) * T,
        y: (m.y + 0.3) * T,
        vx: (rand() - 0.5) * 0.3,
        vy: -0.35,
        life: 420,
        color: rand() < 0.5 ? "#ff8a2a" : "#ffd23f",
      });
    if (g.now < m.stunUntil) continue;
    if (m.kind === ELEMENTAL_KIND && stepElemental(g, m)) continue;
    if (m.windupUntil && g.now >= m.windupUntil) {
      finishMelee(g, m);
      continue;
    }
    if (m.windupUntil) continue;
    if (throws(m) && skeletonThrow(g, m)) continue;
    if (m.kind === GOLEM_KIND && golemSlam(g, m)) continue;
    if (m.kind !== ELEMENTAL_KIND && inReach(targetOf(g, m), m)) {
      m.lost = 0;
      if (g.now >= m.nextHit) m.windupUntil = g.now + KINDS[m.kind].windup;
      continue;
    }
    moveEnemy(g, m, fly);
  }
  g.monsters = g.monsters.filter((m) => {
    if (!m.leaving || g.now - m.leaving < 900) return true;
    const home = m.cell;
    if (m.kind === MIMIC_KIND && g.map[home] === OPEN && !touches(p, home % g.W, Math.floor(home / g.W)))
      g.map[home] = MIMIC;
    return false;
  });
}
