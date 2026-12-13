import { ELITE_REGEN, eliteSet } from "@features/deepdelve/domain/progression";
import { attack, dash, strikable, strikeSpots } from "@features/deepdelve/engine/combat";
import { CLIMB_MS, drawPos, FALL_MS, HANG_MS, JUMP_MS, tweenTo, WALK_MS } from "@features/deepdelve/engine/coordinates";
import { dust, sayOnce, shake } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import { TORCH_REGEN, torchlightAt, torchRestUntil } from "@features/deepdelve/engine/lighting";
import { exposed, hitCell } from "@features/deepdelve/engine/mining";
import type { Aim, Game, Keys, Monster } from "@features/deepdelve/engine/model";
import { liveMonsters, occupies, POISON_TICK_MS, tallOf } from "@features/deepdelve/engine/monsterKinds";
import { supported } from "@features/deepdelve/engine/navigation";
import { blessed, BLESSED_REGEN, hurt, ignitePlayer, LOW_HP, stepGrab } from "@features/deepdelve/engine/playerEffects";
import {
  burden,
  encumbered,
  ENCUMBERED_SLOW,
  OVERLOADED,
  scaled,
  swing,
} from "@features/deepdelve/engine/playerMotion";
import { BEDROCK, cellAt, isOpen, ORE0, T } from "@features/deepdelve/engine/tiles";

const SWEAT_MS = 1100;

function addLadder(g: Game, x: number, y: number) {
  const i = y * g.W + x;
  if (!isOpen(g, x, y) || g.ladders.has(i)) return;
  g.ladders.add(i);
  g.pending.ladders.push(i);
  feat(g, "ladder");
  if (g.feats.ladder === 40) feat(g, "stairway");
}

function foeToward(g: Game, aim: { x: number; y: number }) {
  const p = g.player;
  const { x, y } = p;
  const dx = aim.x - (x + 0.5);
  const dy = aim.y - y;
  const live = liveMonsters(g).filter((m) => strikable(g, m));
  const off = (m: Monster) => {
    if (m.wormBody)
      return Math.min(...strikeSpots(g, m).map(([mx, my]) => Math.hypot(mx + 0.5 - aim.x, my + 0.5 - aim.y)));
    const d = drawPos(m);
    return Math.hypot(d.x + 0.5 - aim.x, Math.max(0, Math.abs(d.y + 1 - tallOf(m) / 2 - aim.y) - (tallOf(m) - 1) / 2));
  };
  const closest = live.reduce<Monster | undefined>((a, m) => (!a || off(m) < off(a) ? m : a), undefined);
  if (closest && off(closest) <= 1.2) return closest;
  return Math.abs(dx) >= Math.abs(dy)
    ? live.find((m) => strikable(g, m, dx < 0 ? -1 : 1))
    : live.find((m) => strikeSpots(g, m).some(([sx, sy]) => sx === x && (dy > 0 ? sy > y : sy < y - 1)));
}

function attackToward(g: Game, aim: { x: number; y: number }) {
  const foe = foeToward(g, aim);
  if (foe) return attack(g, foe);
  const cell = aimCell(g, aim);
  if (cell >= 0) return hitCell(g, cell % g.W, Math.floor(cell / g.W));
  swing(g);
}

function aimCell(g: Game, aim: { x: number; y: number }) {
  if (g.camp) return -1;
  const { x, y } = g.player;
  const dx = aim.x - (x + 0.5);
  const dy = aim.y - y;
  const cx = Math.floor(aim.x);
  const cy = Math.floor(aim.y);
  const solid = (cx2: number, cy2: number) => !isOpen(g, cx2, cy2) && cellAt(g, cx2, cy2) !== BEDROCK;
  const adjacent =
    (Math.abs(cx - x) === 1 && (cy === y || cy === y - 1)) || (cx === x && (cy === y + 1 || cy === y - 2));
  if (adjacent && solid(cx, cy)) return cy * g.W + cx;
  const far = Math.max(Math.abs(cx - x), cy < y - 1 ? y - 1 - cy : cy > y ? cy - y : 0);
  if (far <= g.stats.reach && solid(cx, cy) && exposed(g, cx, cy) && clearLine(g, cx, cy)) return cy * g.W + cx;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const nx = x + (dx < 0 ? -1 : 1);
    const row = (dy < 0 ? [y - 1, y] : [y, y - 1]).find((r) => !isOpen(g, nx, r));
    return row !== undefined && solid(nx, row) ? row * g.W + nx : -1;
  }
  const ry = dy > 0 ? y + 1 : y - 2;
  return solid(x, ry) ? ry * g.W + x : -1;
}

function clearLine(g: Game, cx: number, cy: number) {
  const { x, y } = g.player;
  const ax = x + 0.5;
  const ay = y - 0.5;
  const n = Math.ceil(Math.hypot(cx + 0.5 - ax, cy + 0.5 - ay) * 5);
  for (let k = 1; k < n; k++) {
    const px = Math.floor(ax + ((cx + 0.5 - ax) * k) / n);
    const py = Math.floor(ay + ((cy + 0.5 - ay) * k) / n);
    if ((px === cx && py === cy) || (px === x && (py === y || py === y - 1))) continue;
    if (!isOpen(g, px, py)) return false;
  }
  return true;
}

export function previewTarget(g: Game, keys: Keys) {
  const p = g.player;
  const { x, y } = p;
  if (g.camp || g.asleep || p.t < p.dur) return -1;
  if (g.hover) return aimCell(g, g.hover);
  if (keys.down) return aimCell(g, { x: x + 0.5, y: y + 1.5 });
  if (keys.up) return aimCell(g, { x: x + 0.5, y: y - 1.5 });
  const d = keys.left ? -1 : keys.right ? 1 : p.face;
  return aimCell(g, { x: x + 0.5 + d, y: y - 0.5 });
}

function act(g: Game, keys: Keys, aim: Aim, grounded: boolean) {
  const p = g.player;
  const { x, y } = p;
  const ready = g.now >= p.nextSwing;
  const moving = keys.left || keys.right || keys.up || keys.down || keys.jump;

  const heavy = encumbered(g) && burden(g) >= OVERLOADED;
  const canJump = grounded && !heavy && g.now >= p.rootUntil && isOpen(g, x, y - 2);
  if ((keys.jump || keys.dash) && heavy && grounded)
    sayOnce(g, "nojump", "Overloaded: too heavy to jump or dash. Bank the ore, or sell some to Moss.", "#ffb347");
  const startingJump = keys.jump && canJump && g.now >= p.hangUntil;
  if (keys.dash && !heavy && !startingJump && g.now >= p.nextDash && dash(g, keys)) return;

  if (aim) {
    const dx = aim.x - (x + 0.5);
    if (Math.abs(dx) >= 0.3) p.face = dx < 0 ? -1 : 1;
    if (ready) {
      const foe = foeToward(g, aim);
      if (foe) return attack(g, foe);
      const cell = aimCell(g, aim);
      if (cell >= 0) return hitCell(g, cell % g.W, Math.floor(cell / g.W));
      if (!moving) return void swing(g);
    } else if (!moving) return;
  }
  if (keys.attack && ready) return attackToward(g, { x: x + 0.5 + p.face, y: y - 0.5 });

  if (g.now < p.rootUntil && (keys.jump || keys.left || keys.right || keys.up || keys.down)) return;
  const pace = g.now < p.chilledUntil ? 1.5 : 1;

  if (keys.jump && canJump) {
    const high = g.stats.setBonus === 8 && isOpen(g, x, y - 3);
    const h = high ? 2 : 1;
    const d = keys.left ? -1 : keys.right ? 1 : 0;
    const over =
      d !== 0 &&
      Array.from({ length: h + 1 }, (_, i) => y - 1 - i).every((r) => isOpen(g, x + d, r)) &&
      !liveMonsters(g).some(
        (mm) => mm.dmg > 0 && Array.from({ length: h + 1 }, (_, i) => y - 1 - i).some((r) => occupies(mm, x + d, r)),
      );
    if (d && !aim) p.face = d;
    p.hangUntil = g.now + JUMP_MS * (high ? 1.6 : 1) + HANG_MS;
    p.jumpAt = g.now;
    p.jumpH = h;
    p.jumpTop = y - h;
    g.sfx.push("jump");
    dust(g, x + 0.5, y + 1, 3);
    return tweenTo(p, over ? x + d : x, y - h, JUMP_MS * (high ? 1.6 : 1) * (over ? 1.15 : 1));
  }

  if (keys.left || keys.right) {
    const d = keys.left ? -1 : 1;
    if (!aim) p.face = d;
    const foe = liveMonsters(g).find((mm) => !mm.wormBody && strikable(g, mm, d));
    if (foe && ready && !aim) return attack(g, foe);
    const nx = x + d;
    const blocked = liveMonsters(g).some(
      (mm) => (occupies(mm, nx, y) || occupies(mm, nx, y - 1)) && g.now >= mm.stunUntil && mm.dmg > 0,
    );
    if (blocked) return;
    if (isOpen(g, nx, y) && isOpen(g, nx, y - 1)) {
      if (grounded) dust(g, x + 0.5 - d * 0.3, y + 1, 1);
      return tweenTo(p, nx, y, WALK_MS * pace);
    }
    return hitCell(g, nx, isOpen(g, nx, y - 1) ? y : y - 1);
  }

  if (keys.down) {
    if (isOpen(g, x, y + 1)) return tweenTo(p, x, y + 1, CLIMB_MS * pace);
    return hitCell(g, x, y + 1);
  }

  if (keys.up && !g.camp) {
    addLadder(g, x, y);
    if (isOpen(g, x, y - 2)) {
      addLadder(g, x, y - 1);
      return tweenTo(p, x, y - 1, CLIMB_MS * pace);
    }
    return hitCell(g, x, y - 2);
  }
}

export interface DwarfPose {
  bodyDy: number;
  lean: number;
  leftDy: number;
  rightDy: number;
  leftDx: number;
  rightDx: number;
  blink: boolean;
  glance: boolean;
  dashing: boolean;
  flicker: boolean;
  air: boolean;
  stride: number;
}

export function dwarfPose(g: Game): DwarfPose {
  const p = g.player;
  const now = g.now;
  const k = p.dur > 0 ? Math.min(1, p.t / p.dur) : 1;
  const tweening = k < 1;
  const air =
    p.fell > 0 || !supported(g, p.x, p.y) || (tweening && p.y < p.fromY && !g.ladders.has(p.fromY * g.W + p.x));
  const walking = tweening && p.fromY === p.y && p.fromX !== p.x && now >= p.dashUntil;
  const climbing = tweening && p.fromX === p.x && !air;
  const lead = p.x % 2 === 0;
  const step = walking ? Math.round(Math.sin(k * Math.PI) * 2) : 0;
  const climb = climbing ? (k < 0.5 ? 1 : 0) : 0;
  const idle = !tweening && !air && now - p.landAt > 160;
  const breathe = idle && Math.floor(now / 900) % 2 === 0 ? -1 : 0;
  const squash = now - p.landAt < 140 ? 1 : 0;
  const lean = (now < p.strikeUntil ? 1 : 0) + (now < p.dashUntil ? 1 : 0) - (now < p.hurtUntil ? 1 : 0);
  return {
    bodyDy: breathe + squash + (walking && step > 0 ? -1 : 0) + (air ? -1 : 0),
    lean,
    leftDy: air ? -1 : -(lead ? step : 0) - climb,
    rightDy: air ? -1 : -(lead ? 0 : step) - (climbing ? 1 - climb : 0),
    leftDx: walking ? (lead ? 1 : -1) * (step > 0 ? 1 : 0) : air ? 1 : 0,
    rightDx: walking ? (lead ? -1 : 1) * (step > 0 ? 1 : 0) : air ? -1 : 0,
    blink: now % 3600 < 130,
    glance: idle && now - g.lastInput > 5000 && Math.floor(now / 2200) % 3 === 2,
    dashing: now < p.dashUntil,
    flicker: now < p.invulnUntil && Math.floor(now / 60) % 2 === 0,
    air,
    stride: walking ? Math.sin(k * Math.PI) * (lead ? 1 : -1) : 0,
  };
}

export function stepPlayer(g: Game, dt: number, keys: Keys, aim: Aim) {
  const p = g.player;
  const max = g.stats.maxHp;
  const light = g.now > torchRestUntil(g) ? torchlightAt(g, p.x, p.y - 1) : null;
  const rest = light ? TORCH_REGEN * (light === "regular" ? 1 : 2) : 0;
  const poisoned = g.now < p.poisonUntil;
  const mending = blessed(g, "regen") || blessed(g, "christmas");
  const elite = eliteSet(g.stats.setBonus);
  const regen = poisoned
    ? 0
    : (g.pet?.key === "fox" ? 0.06 : g.pet?.key === "wisp" ? 0.03 : 0) + rest + (mending ? BLESSED_REGEN : 0) + (elite ? ELITE_REGEN : 0);
  p.hp = Math.min(max, p.hp + max * regen * (dt / 1000));
  if (elite) p.burnUntil = 0;
  else if (g.now < p.burnUntil && g.now >= p.nextBurn) {
    p.nextBurn = g.now + 1000;
    hurt(g, g.info.monsterDamage * 0.2, "#ff8a2a", "fire");
  }
  if (poisoned && g.now >= p.nextPoison) {
    p.nextPoison = g.now + POISON_TICK_MS;
    hurt(g, g.info.monsterDamage * 0.15, "#7ee05a");
  }
  if (p.t < p.dur) {
    p.t += p.fell || !encumbered(g) ? dt : dt / scaled(ENCUMBERED_SLOW, burden(g));
    return;
  }
  const grounded = !isOpen(g, p.x, p.y + 1) || g.ladders.has(p.y * g.W + p.x);
  if (!grounded && g.now >= p.hangUntil) {
    p.fell++;
    const d = g.asleep || g.grab || g.now < p.rootUntil ? 0 : keys.left ? -1 : keys.right ? 1 : 0;
    const drift = d !== 0 && isOpen(g, p.x + d, p.y) && isOpen(g, p.x + d, p.y + 1);
    if (d && !aim) p.face = d;
    return tweenTo(p, drift ? p.x + d : p.x, p.y + 1, (p.fell === 1 ? FALL_MS * 2 : FALL_MS) * (drift ? 1.3 : 1));
  }
  if (grounded && p.fell > 0) {
    p.landAt = g.now;
    dust(g, p.x + 0.5, p.y + 1, Math.min(12, 3 + p.fell * 2));
    if (p.fell >= 8) feat(g, "bigFall");
    if (p.fell >= 3) {
      g.sfx.push("land");
      shake(g, 2, 120);
    }
    p.fell = 0;
  }
  if (grounded && g.hotOre >= 0 && cellAt(g, p.x, p.y + 1) === ORE0 + g.hotOre && !g.asleep && ignitePlayer(g, 400)) {
    sayOnce(g, "hotOre", "Scorching Cinder scorches your boots! Don't stand on it.", "#ff8a33");
  }
  if ((p.hp < max * LOW_HP || encumbered(g)) && g.now >= p.nextSweat && !g.asleep) {
    p.nextSweat = g.now + SWEAT_MS;
    g.parts.push({
      x: (p.x + 0.5 + p.face * 0.25) * T,
      y: (p.y - 1.4) * T,
      vx: -p.face * 0.5,
      vy: -1.1,
      life: 500,
      color: "#8fd3ff",
    });
  }
  if (!g.asleep && !stepGrab(g, keys)) act(g, keys, aim, grounded);
}
