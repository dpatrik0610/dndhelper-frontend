import { tweenTo } from "@features/deepdelve/engine/coordinates";
import { impact, say, sayOnce, shake, tell } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import type { Game, Monster, Player } from "@features/deepdelve/engine/model";
import {
  BREATH_BURN_MS,
  BREATH_EMBER_MS,
  BREATH_EVERY,
  BREATH_MS,
  BREATH_RANGE,
  breathCells,
  cellsOf,
  ELEMENTAL_KIND,
  KINDS,
  WYRM_BITE_EVERY,
  WYRM_H,
  WYRM_KIND,
  WYRM_SPIT_EVERY,
  WYRM_SPIT_RANGE,
  WYRM_SPIT_SHARE,
  WYRM_SPIT_SPEED,
  WYRM_SPIT_WINDUP,
  WYRM_W,
  WYRM_WAKE,
} from "@features/deepdelve/engine/monsterKinds";
import { hurt, ignitePlayer } from "@features/deepdelve/engine/playerEffects";
import { isOpen, T } from "@features/deepdelve/engine/tiles";

export function stepElemental(g: Game, m: Monster) {
  const p = g.player;
  if (m.windupUntil) {
    if (g.now < m.windupUntil) return true;
    m.windupUntil = 0;
    m.nextHit = g.now + BREATH_EVERY;
    m.breathUntil = g.now + BREATH_MS;
    g.sfx.push("bolt");
    const cells = breathCells(g, m);
    for (const i of cells) if (!isOpen(g, i % g.W, Math.floor(i / g.W) + 1)) g.embers.set(i, g.now + BREATH_EMBER_MS);
    const hit = cells.some((i) => i % g.W === p.x && [p.y, p.y - 1].includes(Math.floor(i / g.W)));
    if (!hit) return true;
    const before = p.hp;
    hurt(g, m.dmg, "#ff8a2a", "fire");
    if (p.hp >= before) return true;
    const burning = ignitePlayer(g, BREATH_BURN_MS);
    const d = m.breathDir;
    if (p.t >= p.dur && isOpen(g, p.x + d, p.y) && isOpen(g, p.x + d, p.y - 1)) tweenTo(p, p.x + d, p.y, 140);
    if (burning) say(g, (p.x + 0.5) * T, (p.y - 2) * T, "Scorched!", "#ff8a2a", 700);
    return true;
  }
  if (g.now < m.nextHit) return false;
  const dir = Math.sign(p.x - m.x) || p.face * -1;
  const aligned = m.y === p.y || m.y === p.y - 1;
  if (!aligned || Math.abs(p.x - m.x) > BREATH_RANGE) return false;
  if (!breathCells(g, m, dir).some((i) => i % g.W === p.x)) return false;
  m.lost = 0;
  m.breathDir = dir;
  m.windupUntil = g.now + KINDS[ELEMENTAL_KIND].windup;
  sayOnce(g, "elemental", "A fire elemental draws breath. Step out of its line, or above it.", "#ff8a6a");
  return true;
}

const wyrmFits = (g: Game, m: Monster, x: number, y: number) =>
  cellsOf(m, x, y).every(
    ([cx, cy]) => isOpen(g, cx, cy) && !(cx === g.player.x && (cy === g.player.y || cy === g.player.y - 1)),
  );

export const wyrmBites = (p: Player, m: Monster) =>
  [p.y, p.y - 1].some((py) => p.x >= m.x - 1 && p.x <= m.x + WYRM_W && py >= m.y - WYRM_H && py <= m.y + 1);

export function stepWyrm(g: Game, m: Monster) {
  const p = g.player;
  const cx = m.x + WYRM_W / 2;
  const cy = m.y - 1;
  const dist = Math.hypot(p.x + 0.5 - cx, p.y - 0.5 - cy);
  if (!m.awake) {
    if ((dist > WYRM_WAKE && m.hp >= m.maxHp) || g.asleep) return;
    m.awake = true;
    m.nextSlam = g.now + 1600;
    m.nextHit = g.now + 1200;
    tell(g, "The Ashen Wyrm wakes!", "#ff6a3a");
    impact(g, cx * T, cy * T, "wyrm", 40);
    sayOnce(
      g,
      "wyrm",
      "A dragon! It bites hard, spits fire and shrugs off fire. Only steel and bombs hurt it.",
      "#ff8a6a",
    );
    shake(g, 6, 600);
    g.sfx.push("seal");
    feat(g, "wyrmWake");
    return;
  }
  if (m.windupUntil) {
    if (g.now < m.windupUntil) return;
    m.windupUntil = 0;
    m.nextHit = g.now + WYRM_BITE_EVERY;
    m.lungeUntil = g.now + 200;
    if (wyrmBites(p, m)) hurt(g, m.dmg);
    else {
      say(g, (p.x + 0.5) * T, (p.y - 2) * T, "miss", "#a59c8e", 500);
      feat(g, "sidestep");
    }
    return;
  }
  if (m.slamAt) {
    if (g.now < m.slamAt) return;
    m.slamAt = 0;
    m.nextSlam = g.now + WYRM_SPIT_EVERY;
    const face = p.x + 0.5 < cx ? -1 : 1;
    const ox = face > 0 ? m.x + WYRM_W - 0.1 : m.x + 0.1;
    const oy = m.y - 1.9;
    const tx = p.x + 0.5 - ox;
    const ty = p.y - 0.5 - oy;
    const len = Math.hypot(tx, ty) || 1;
    g.spits.push({
      x: ox,
      y: oy,
      vx: (tx / len) * WYRM_SPIT_SPEED,
      vy: (ty / len) * WYRM_SPIT_SPEED,
      life: 2600,
      dmg: Math.round(m.dmg * WYRM_SPIT_SHARE),
    });
    g.sfx.push("bolt");
    return;
  }
  const near = wyrmBites(p, m);
  if (near && g.now >= m.nextHit) {
    m.windupUntil = g.now + KINDS[WYRM_KIND].windup;
    return;
  }
  if (!near && dist <= WYRM_SPIT_RANGE && g.now >= m.nextSlam) {
    m.slamAt = g.now + WYRM_SPIT_WINDUP;
    return;
  }
  if (m.t < m.dur || g.now < m.nextMove) return;
  m.nextMove = g.now + m.moveMs * (g.now < m.slowUntil ? 2 : 1);
  if (near) return;
  const tx = p.x + 0.5 < cx ? p.x + 1 : p.x - WYRM_W;
  const ty = p.y;
  let best: [number, number] | null = null;
  let bestD = (m.x - tx) ** 2 + (m.y - ty) ** 2;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || !wyrmFits(g, m, m.x + dx, m.y + dy)) continue;
      const d = (m.x + dx - tx) ** 2 + (m.y + dy - ty) ** 2;
      if (d < bestD) {
        bestD = d;
        best = [m.x + dx, m.y + dy];
      }
    }
  if (best) tweenTo(m, best[0], best[1], m.moveMs * 0.9);
}
