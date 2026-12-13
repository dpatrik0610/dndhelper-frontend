import { canSolo } from "@features/deepdelve/art/pets";
import { SETS } from "@features/deepdelve/domain/gear";
import { CLEAVE_LIMIT, CLEAVE_SHARE, critHit, dashHit, eliteSet } from "@features/deepdelve/domain/progression";
import { addMonster } from "@features/deepdelve/engine/actors";
import { drawPos, knockback, tweenTo } from "@features/deepdelve/engine/coordinates";
import { burst, dust, impact, say, sayOnce, shake, tell } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import { HOLY_TORCH_COLOR } from "@features/deepdelve/engine/lighting";
import type { Game, Keys, Monster } from "@features/deepdelve/engine/model";
import {
  cellsOf,
  CUBE_GENS,
  CUBE_KIND,
  ELEMENTAL_KIND,
  isWyrm,
  KINDS,
  liveMonsters,
  LOB_EVERY_MS,
  magmaWormParts,
  MIMIC_KIND,
  reaches,
  SALAMANDER_KIND,
  SKELETON_KIND,
  touches,
  WYRM_H,
  WYRM_W,
  XORN_KIND,
} from "@features/deepdelve/engine/monsterKinds";
import { supported } from "@features/deepdelve/engine/navigation";
import { FROST_COLOR, hurt, WARD_SET } from "@features/deepdelve/engine/playerEffects";
import { DASH_MS, swing } from "@features/deepdelve/engine/playerMotion";
import { isOpen, T } from "@features/deepdelve/engine/tiles";

export const dashCooldown = (g: Game) => g.stats.dashMs ?? 1200;

const dashColor = (set: number) =>
  eliteSet(set) ? SETS[set].base : set > 0 ? (SETS[set].gem ?? SETS[set].base) : "#9fe6ff";

const IFRAME_MS = 380;

const COMBO_MS = 1100;

const HITSTUN_MS = 260;

export const SWORD_SWING_MS = 240;

export const SWORD_CLEAVE_REACH = 2;

export const SWORD_CLEAVE_SHARE = 0.6;

export const strikeSpots = (g: Game, m: Monster): [number, number][] => {
  if (m.wormBody)
    return magmaWormParts(m).flatMap((part) => {
      const { x, y } = drawPos(part);
      const positions: [number, number][] = [
        [part.x, part.y],
        [Math.round(x), Math.round(y)],
      ];
      return positions.filter(([cx, cy]) => isOpen(g, cx, cy));
    });
  const d = drawPos(m);
  return [...cellsOf(m), ...cellsOf(m, Math.round(d.x), Math.round(d.y))];
};

export const strikable = (g: Game, m: Monster, dir?: number) =>
  strikeSpots(g, m).some(([x, y]) => {
    const p = g.player;
    const dx = x - p.x;
    if (dir === undefined) return touches(p, x, y) || (Math.abs(dx) === 1 && y === p.y + 1);
    return ((y === p.y || y === p.y - 1) && (dx === dir || dx === 0)) || (y === p.y + 1 && dx === dir);
  });

function killMonster(g: Game, m: Monster, by: string | null) {
  m.hp = 0;
  g.monsters = g.monsters.filter((x) => x !== m);
  g.sfx.push("kill");
  if (isWyrm(m)) {
    g.pending.wyrm = true;
    const cx = (m.x + WYRM_W / 2) * T;
    const cy = (m.y - 1) * T;
    for (const color of ["#ffe066", "#ff8a2a", "#c22a1a", "#fff3a0"]) burst(g, cx, cy, color, 40, 3.6);
    impact(g, cx, cy, "wyrm", 57);
    tell(g, "The Ashen Wyrm falls!", "#ffd77a");
    shake(g, 8, 700);
    g.sfx.push("jackpot");
    feat(g, "wyrmSlain");
    return;
  }
  if (m.kind === MIMIC_KIND) {
    g.pending.mimics.push(m.cell);
    burst(g, (m.x + 0.5) * T, (m.y + 0.5) * T, "#ffd77a", 30, 3);
    impact(g, (m.x + 0.5) * T, (m.y + 0.5) * T, "treasure", 18);
  } else if (!m.gen) {
    g.pending.kills++;
    if (m.kind === SALAMANDER_KIND) g.pending.salamanders++;
  }
  if (!m.gen) feat(g, `kill${m.kind}`);
  if (m.gen >= CUBE_GENS) feat(g, "cubelet");
  if (by) feat(g, "petKill");
  if (g.player.hp <= g.stats.maxHp * 0.1) feat(g, "closeShave");
  const cx = (m.x + 0.5) * T;
  const cy = (m.y + 0.5) * T;
  burst(g, cx, cy, "#d6d0c4", 14, 2.2);
  if (m.kind === CUBE_KIND && m.gen < CUBE_GENS) return splitCube(g, m);
  say(g, cx, cy - 10, by ? `${by} finished it!` : `${m.def.name} defeated`, "#ffd77a", 1300);
  if (m.kind === 5 && reaches(g.player, m)) {
    feat(g, "blasted");
    burst(g, cx, cy, "#ff8a2a", 20, 2.6);
    hurt(g, Math.round(m.dmg * 0.5), "#ff8a2a", "fire");
  }
}

function splitCube(g: Game, m: Monster) {
  const cx = (m.x + 0.5) * T;
  const cy = (m.y + 0.5) * T;
  say(g, cx, cy - 10, m.gen ? "It splits again!" : "It splits!", "#9be07a", 1100);
  burst(g, cx, cy, "#9be07a", 18, 2.4);
  g.sfx.push("squish");
  for (const dir of [-1, 1]) {
    const c = addMonster(g, CUBE_KIND, m.x, m.y, m.gen + 1);
    c.nextMove = g.now + 500;
    c.nextHit = g.now + 700;
    c.stunUntil = g.now + 250;
    const nx = m.x + dir;
    const free = !g.monsters.some((o) => o !== c && o.x === nx && o.y === m.y) && !touches(g.player, nx, m.y);
    if (isOpen(g, nx, m.y) && free) tweenTo(c, nx, m.y, 160);
  }
}

export function shove(g: Game, m: Monster) {
  const p = g.player;
  if (g.now < p.invulnUntil) return void say(g, (p.x + 0.5) * T, (p.y - 1.5) * T, "Dodged!", "#9fe6ff", 600);
  const dir = Math.sign(p.x - m.x) || -p.face;
  say(g, (p.x + 0.5) * T, (p.y - 1.5) * T, "Boing!", "#9be07a", 600);
  g.sfx.push("squish");
  feat(g, "bounced");
  shake(g, 1, 80);
  if (p.t >= p.dur && isOpen(g, p.x + dir, p.y) && isOpen(g, p.x + dir, p.y - 1)) tweenTo(p, p.x + dir, p.y, 120);
}

export function damageMonster(
  g: Game,
  m: Monster,
  dmg: number,
  crit: boolean,
  byPet: string | null,
  element: "physical" | "fire" | "holy" | "cold" = "physical",
) {
  const fire = element === "fire";
  const cx = (m.x + (isWyrm(m) ? WYRM_W / 2 : 0.5)) * T;
  const cy = (m.y - (isWyrm(m) ? WYRM_H - 1 : 0)) * T;
  if ((isWyrm(m) || m.kind === ELEMENTAL_KIND) && fire) {
    m.burnUntil = 0;
    say(g, cx, cy - 4, "Immune to fire", "#ffb347", 700);
    if (isWyrm(m)) sayOnce(g, "wyrmFire", "Fire washes off its scales. Use your pick, or a bomb.", "#ffb347");
    else sayOnce(g, "elementalFire", "Fire only feeds a fire elemental. Use your pick, or a bomb.", "#ffb347");
    return;
  }
  m.flashUntil = g.now + 120;
  if (m.kind === MIMIC_KIND && !fire) {
    if (!byPet) feat(g, "clang");
    m.stunUntil = Math.max(m.stunUntil, g.now + (byPet ? 200 : 450));
    say(g, cx, cy - 4, "Clang!", "#c8c0b0", 500);
    g.sfx.push("clang");
    if (!m.petBlocked) {
      m.petBlocked = true;
      tell(g, g.firebolt ? "Only fire hurts it! (F)" : "Only fire hurts it!", "#ffb347");
    }
    return;
  }
  if (m.ward > 0) {
    if (fire) {
      m.ward--;
      burst(g, cx, cy + 8, "#9fe6ff", m.ward ? 12 : 30, m.ward ? 1.8 : 3);
      impact(g, cx, cy + 8, "ward", m.ward ? 12 : 25);
      if (m.ward) say(g, cx, cy - 4, "The ward cracks!", "#9fe6ff", 900);
      else {
        say(g, cx, cy - 6, "Ward shattered!", "#9fe6ff", 1300);
        g.sfx.push("shatter");
        feat(g, "wardBreak");
        m.stunUntil = g.now + 700;
        m.windupUntil = 0;
      }
      return;
    }
    say(g, cx, cy - 4, "Warded!", "#9fe6ff", 500);
    g.sfx.push("clang");
    sayOnce(
      g,
      "ward",
      g.firebolt
        ? "Its ward turns steel. Break it with firebolt (F)!"
        : "Its ward turns steel. Only fire breaks it. Run!",
      "#9fe6ff",
    );
    return;
  }
  const hide = m.kind === XORN_KIND && !crit && !fire;
  const resistant = fire && KINDS[m.kind].fireResist;
  const exposed = g.now < m.armorBrokenUntil;
  const armoredDamage = exposed ? Math.round(dmg * 1.25) : dmg;
  const dealt = resistant
    ? Math.max(1, Math.round(armoredDamage * 0.5))
    : hide && !exposed
      ? Math.max(1, Math.round(dmg * 0.75))
      : armoredDamage;
  if (byPet && !canSolo(g.pet?.art.tier ?? 0, g.depth) && m.hp - dealt <= 0) {
    if (m.hp > 1) m.hp = 1;
    else if (!m.petBlocked) {
      m.petBlocked = true;
      tell(g, "Needs your pickaxe!", "#ffb347");
    }
    return;
  }
  if (hide && !byPet)
    sayOnce(g, "stonehide", "Its stone hide blocks a quarter of the blow. Crits and fire bite in full.", "#c9b8a0");
  m.hp -= dealt;
  g.sfx.push(crit ? "crit" : hide ? "clang" : "hit");
  const holy = element === "holy";
  const color = crit
    ? "#ffe066"
    : fire
      ? "#ffab65"
      : holy
        ? HOLY_TORCH_COLOR
        : element === "cold"
          ? FROST_COLOR
          : hide
            ? "#a59c8e"
            : "#ffffff";
  say(g, cx, cy, String(Math.round(dealt)), color, 600);
  burst(g, cx, cy + 8, holy ? HOLY_TORCH_COLOR : "#ffffff", crit ? 6 : 3);
  if (crit) impact(g, cx, cy + 8, "strike", 16);
  if (m.hp > 0) return;
  if (m.kind === SKELETON_KIND && !crit && !m.revived && !byPet) {
    m.revived = true;
    m.hp = Math.ceil(m.maxHp / 2);
    tell(g, "It pulls itself back together!", "#e8e0cc");
    return;
  }
  killMonster(g, m, byPet);
}

export function attack(g: Game, m: Monster) {
  const p = g.player;
  if (g.now < p.nextSwing) return;
  const cleaving = g.stats.cleave;
  const crit = swing(g, cleaving);
  const secondary = cleaving
    ? liveMonsters(g)
        .filter((other) => other !== m && strikable(g, other))
        .slice(0, CLEAVE_LIMIT - 1)
    : [];
  p.critStreak = crit ? p.critStreak + 1 : 0;
  if (p.critStreak === 3) feat(g, "hatTrick");
  const airborne = !supported(g, p.x, p.y);
  p.combo = g.now < p.comboUntil ? p.combo + 1 : 1;
  p.comboUntil = g.now + COMBO_MS;
  const heavy = p.combo >= 3;
  let dmg = crit ? critHit(g.stats) : g.stats.power;
  if (g.pet?.key === "fox") dmg *= 1.15;
  if (crit && g.petActor?.key === "fox") {
    dmg *= 1.5;
    burst(g, (m.x + 0.5) * T, m.y * T, "#fff3b0", 10, 2);
  }
  const cx = (m.x + 0.5) * T;
  const cy = m.y * T;
  if (airborne) {
    dmg *= 1.5;
    feat(g, "jumpStrike");
    say(g, cx, cy - 16, "JUMP STRIKE!", "#9fe6ff", 900);
  }
  if (heavy) {
    p.combo = 0;
    p.heavyAt = g.now;
    dmg *= 1.5;
    say(g, cx, cy - 22, "SMASH!", "#ffb347", 900);
    burst(g, cx, cy + 8, "#ffb347", 14, 2.6);
    impact(g, cx, cy + 8, "strike", airborne ? 25 : 20, airborne ? "#9fe6ff" : undefined);
    g.sfx.push("smash");
    feat(g, "smash");
  } else if (p.combo === 2) say(g, cx + 10, cy - 12, "x2", "#ffe066", 600);
  const tier = g.tiers.pickaxe;
  if (eliteSet(tier)) impact(g, cx, cy + 8, tier === 10 ? "stellar" : "crimson", heavy || crit ? 25 : 17);
  strikeMonster(g, m, Math.round(dmg), crit, heavy, airborne);
  for (const other of secondary) strikeMonster(g, other, Math.round(dmg * CLEAVE_SHARE), crit, heavy, airborne);
  if (crit || heavy || airborne) shake(g, heavy ? 3 : 2, heavy ? 180 : 120);
}

function strikeMonster(g: Game, m: Monster, dmg: number, crit: boolean, heavy: boolean, airborne: boolean) {
  damageMonster(g, m, dmg, crit, null);
  if (m.hp <= 0 && heavy) feat(g, "smashKill");
  if (m.hp <= 0 && airborne) feat(g, "jumpKill");
  if (m.hp <= 0 || m.kind === MIMIC_KIND || isWyrm(m) || m.ward > 0) return;
  const poise = KINDS[m.kind].poise;
  m.poise = (m.poise || poise) - 1;
  if (crit || heavy || m.poise <= 0) {
    m.poise = poise;
    m.windupUntil = 0;
    if (m.throwAt) {
      m.throwAt = 0;
      m.nextThrow = g.now + LOB_EVERY_MS / 2;
    }
    if (m.slamAt) {
      m.slamAt = 0;
      say(g, (m.x + 0.5) * T, m.y * T - 6, "Slam broken!", "#9db6ff", 900);
    }
    m.stunUntil = Math.max(m.stunUntil, g.now + HITSTUN_MS * (heavy ? 2 : 1));
    knockback(g, m, heavy || crit ? 2 : 1);
  }
  if (!crit) return;
  const set = g.stats.setBonus;
  if (set === 6) {
    m.slowUntil = g.now + 3000;
    burst(g, (m.x + 0.5) * T, m.y * T, "#f0a8ff", 8, 1.4);
  }
  if (set === 7) {
    m.burnUntil = g.now + 3000;
    m.nextBurn = g.now + 600;
  }
}

function dashStrike(g: Game, m: Monster) {
  const set = g.stats.setBonus;
  const crit = set === 10;
  const dmg = dashHit(g.stats);
  say(g, (m.x + 0.5) * T, m.y * T - 12, "Dash strike!", SETS[set].gem ?? dashColor(set), 600);
  if (eliteSet(set)) {
    impact(g, (m.x + 0.5) * T, (m.y + 0.5) * T, crit ? "starmetalDashHit" : "adamantineDashHit", 23);
  }
  damageMonster(g, m, Math.round(dmg), crit, null, set === 7 ? "fire" : "physical");
  if (m.hp <= 0) {
    feat(g, "dashKill");
    return;
  }
  if (set === 4) m.slowUntil = g.now + 2000;
  if (set === 7) {
    m.burnUntil = g.now + 3000;
    m.nextBurn = g.now + 600;
  }
  if (set === 6 || eliteSet(set)) m.stunUntil = Math.max(m.stunUntil, g.now + 500);
  if (set === 2 || eliteSet(set)) knockback(g, m, eliteSet(set) ? 2 : 1);
}

export function dash(g: Game, keys: Keys) {
  const p = g.player;
  const set = g.stats.setBonus;
  const d = keys.left ? -1 : keys.right ? 1 : p.face;
  let to = p.x;
  for (let k = 1; k <= (g.stats.dashTiles ?? 2); k++) {
    const nx = p.x + d * k;
    if (!isOpen(g, nx, p.y) || !isOpen(g, nx, p.y - 1)) break;
    to = nx;
  }
  if (to === p.x) return false;
  const from = p.x;
  p.nextDash = g.now + dashCooldown(g);
  p.dashUntil = g.now + DASH_MS;
  p.dashTrail = { from, to, y: p.y, tier: set };
  p.invulnUntil = g.now + IFRAME_MS;
  g.sfx.push("dash");
  feat(g, "dash");
  tweenTo(p, to, p.y, DASH_MS);
  if (set === WARD_SET) {
    dust(g, from + 0.5, p.y + 1, 6);
    impact(g, (from + 0.5) * T, (p.y + 1) * T - 3, "byeshkDash", 13);
    for (let x = from; x !== to + d; x += d) burst(g, (x + 0.5) * T, (p.y + 0.5) * T, dashColor(set), 3, 1.2);
  }
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  for (const m of liveMonsters(g)) {
    const cells = m.wormBody ? cellsOf(m) : [[m.x, m.y]];
    if (cells.some(([x, y]) => x >= lo && x <= hi && (y === p.y || y === p.y - 1))) dashStrike(g, m);
  }
  return true;
}
