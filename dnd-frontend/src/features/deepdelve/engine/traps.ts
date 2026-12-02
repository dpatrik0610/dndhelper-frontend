import { damageMonster } from "@features/deepdelve/engine/combat";
import { drawPos, playerPos } from "@features/deepdelve/engine/coordinates";
import { burst, impact, say, sayOnce, shake, tell } from "@features/deepdelve/engine/feedback";
import type { Game } from "@features/deepdelve/engine/model";
import { ELEMENTAL_KIND, hasLivingWyrm } from "@features/deepdelve/engine/monsterKinds";
import { FROST_COLOR, hurt, ignitePlayer } from "@features/deepdelve/engine/playerEffects";
import { spawn } from "@features/deepdelve/engine/spawning";
import { isOpen, OPEN, rand, T } from "@features/deepdelve/engine/tiles";

export type TrapKey = "spikes" | "tripwire" | "frost" | "geyser" | "draft" | "magma" | "bones" | "rune" | "shards";

export const SHARD_WARN_MS = 700;

export interface Trap {
  i: number;
  key: TrapKey;
  phase: number;
  armedAt: number;
  sprung: boolean;
  fireAt: number;
  firedAt: number;
  hitCycle: number;
  frostHits?: { cycle: number; monsters: Set<number> };
  target: number;
}

export const TRAPS: { key: TrapKey; depth: number; name: string; does: string }[] = [
  {
    key: "spikes",
    depth: 2,
    name: "Spike plate",
    does: "A pressure plate hidden in the floor. Step on it and spikes jab up, then it re-arms.",
  },
  {
    key: "tripwire",
    depth: 3,
    name: "Rockfall tripwire",
    does: "A wire across the tunnel. Snap it and rocks come down a moment later on the three tiles around it.",
  },
  {
    key: "frost",
    depth: 4,
    name: "Frost vent",
    does: "Blows freezing mist across the tunnel. It deals cold damage, slows your movement and swings, and hurts Fire Elementals caught in the gust.",
  },
  {
    key: "geyser",
    depth: 5,
    name: "Fire geyser",
    does: "Hisses, then erupts in a column of fire that leaves you burning.",
  },
  {
    key: "draft",
    depth: 6,
    name: "Guttering draft",
    does: "A cold gust from a crack in the floor. It does no harm, but your lantern gutters to half for a few seconds.",
  },
  {
    key: "magma",
    depth: 7,
    name: "Magma crust",
    does: "A thin skin over molten rock. It burns for as long as you stand on it.",
  },
  {
    key: "bones",
    depth: 8,
    name: "Bone rattle",
    does: "A string of old bones across the way. Brush it and the clatter calls monsters to you.",
  },
  {
    key: "rune",
    depth: 9,
    name: "Rune mine",
    does: "A faint glyph on the floor. It flares a second after you step on it, then blows.",
  },
  {
    key: "shards",
    depth: 10,
    name: "Star-shard field",
    does: "Bits of the fallen star rain down here. Watch for the glowing marks and step off them.",
  },
];

const TRAP_CYCLE: Partial<Record<TrapKey, number>> = { frost: 4200, geyser: 3600, draft: 6000 };

const TRAP_ACTIVE_MS = 900;

const TRAP_WARN_MS = 700;

const FROST_ACTIVE_MS = 1250;

const FROST_CHILL_MS = 2500;

const DIM_MS = 4000;

const seeded = (text: string) => {
  let h = 2166136261;
  for (let k = 0; k < text.length; k++) h = Math.imul(h ^ text.charCodeAt(k), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function placeTraps(g: Game, seed: string): Trap[] {
  const pool = TRAPS.filter((t) => t.depth <= g.depth);
  if (!pool.length) return [];
  const newest = pool[pool.length - 1];
  const r = seeded(`${g.depth}:${seed}`);
  const spots: number[] = [];
  for (let i = g.W; i < g.map.length - g.W; i++) {
    if (i % g.W <= g.liftX + 8 || g.map[i] !== OPEN || g.map[i + g.W] === OPEN || i === g.trader) continue;
    spots.push(i);
  }
  const out: Trap[] = [];
  const want = Math.round((3 + g.depth) * Math.max(1, g.map.length / 4000));
  for (let tries = 0; out.length < want && tries < want * 20 && spots.length; tries++) {
    const i = spots[Math.floor(r() * spots.length)];
    const close = out.some(
      (t) => Math.abs((t.i % g.W) - (i % g.W)) + Math.abs(Math.floor(t.i / g.W) - Math.floor(i / g.W)) < 5,
    );
    if (close) continue;
    const key = r() < 0.4 ? newest.key : pool[Math.floor(r() * pool.length)].key;
    out.push({
      i,
      key,
      phase: Math.floor(r() * 6000),
      armedAt: 0,
      sprung: false,
      fireAt: 0,
      firedAt: -1e9,
      hitCycle: -1,
      target: -1,
    });
  }
  return out;
}

export const trapCycle = (g: Game, t: Trap) => {
  const period = TRAP_CYCLE[t.key];
  if (!period) return null;
  const at = (g.now + t.phase) % period;
  const activeMs = t.key === "frost" ? FROST_ACTIVE_MS : TRAP_ACTIVE_MS;
  const elapsed = at - (period - activeMs);
  return {
    n: Math.floor((g.now + t.phase) / period),
    active: elapsed >= 0,
    warn: elapsed >= -TRAP_WARN_MS,
    progress: Math.max(0, elapsed) / activeMs,
  };
};

export function frostVentCells(g: Game, vent: number): number[] {
  const x = vent % g.W;
  const y = Math.floor(vent / g.W);
  const cells: number[] = [];
  for (let row = y; row >= y - 2 && isOpen(g, x, row); row--) {
    cells.push(row * g.W + x);
    for (const direction of [-1, 1]) {
      for (let offset = 1; offset <= 2 && isOpen(g, x + direction * offset, row); offset++) {
        cells.push(row * g.W + x + direction * offset);
      }
    }
  }
  return cells;
}

function stepFrostVent(g: Game, t: Trap, cycle: number) {
  const cloud = frostVentCells(g, t.i);
  const inCloud = ({ x, y }: { x: number; y: number }) => cloud.includes(Math.round(y) * g.W + Math.round(x));
  const p = g.player;
  if (t.hitCycle !== cycle) {
    const pos = playerPos(g);
    if (inCloud(pos) || inCloud({ x: pos.x, y: pos.y - 1 })) {
      t.hitCycle = cycle;
      const hp = p.hp;
      hurt(g, Math.min(g.info.monsterDamage * 0.15, g.stats.maxHp * 0.05), FROST_COLOR, "cold");
      if (p.hp < hp) {
        p.chilledUntil = g.now + FROST_CHILL_MS;
        p.slowUntil = Math.max(p.slowUntil, p.chilledUntil);
      }
      sayOnce(g, "trap-frost", "Frost vent!", "#ff8a6a");
    }
  }
  for (const m of g.monsters) {
    if (m.kind !== ELEMENTAL_KIND || m.hp <= 0 || m.leaving || !inCloud(drawPos(m))) continue;
    if (t.frostHits?.cycle !== cycle) t.frostHits = { cycle, monsters: new Set() };
    if (t.frostHits.monsters.has(m.id)) continue;
    t.frostHits.monsters.add(m.id);
    damageMonster(g, m, Math.max(1, Math.round(m.maxHp * 0.1)), false, null, "cold");
  }
}

const trapName = (key: TrapKey) => TRAPS.find((t) => t.key === key)?.name ?? key;

function springLater(g: Game, t: Trap, tx: number, ty: number) {
  const p = g.player;
  const hit = g.info.monsterDamage;
  t.fireAt = 0;
  t.firedAt = g.now;
  shake(g, 3, 220);
  if (t.key === "tripwire") {
    for (let dx = -1; dx <= 1; dx++) burst(g, (tx + dx + 0.5) * T, (ty - 1) * T, "#8a7f72", 8, 2);
    if (Math.abs(p.x - tx) <= 1 && Math.abs(p.y - ty) <= 1) hurt(g, hit * 0.9);
  } else {
    burst(g, (tx + 0.5) * T, (ty + 0.5) * T, "#ff6a3a", 30, 3);
    burst(g, (tx + 0.5) * T, (ty + 0.5) * T, "#ffd23f", 16, 2.4);
    impact(g, (tx + 0.5) * T, (ty + 0.5) * T, "blast", 2 * T, "#d78aff");
    if (Math.abs(p.x - tx) <= 2 && Math.abs(p.y - ty) <= 2) hurt(g, hit * 1.2);
  }
}

function stepShards(g: Game, t: Trap, tx: number, ty: number) {
  const p = g.player;
  if (Math.abs(p.x - tx) > 8 || Math.abs(p.y - ty) > 5 || g.now < t.armedAt) return;
  if (t.target < 0) {
    const inField = Math.abs(p.x - tx) <= 3 && Math.abs(p.y - ty) <= 2;
    const x = inField && rand() < 0.6 ? p.x : tx + Math.floor(rand() * 7) - 3;
    let y = inField ? p.y : ty;
    while (y < g.H - 1 && isOpen(g, x, y + 1)) y++;
    if (!isOpen(g, x, y)) return;
    t.target = y * g.W + x;
    t.armedAt = g.now + SHARD_WARN_MS;
    return;
  }
  const sx = t.target % g.W;
  const sy = Math.floor(t.target / g.W);
  burst(g, (sx + 0.5) * T, (sy + 0.5) * T, "#c9d6ff", 14, 2.2);
  impact(g, (sx + 0.5) * T, (sy + 0.5) * T, "ward", 14);
  if (p.x === sx && Math.abs(p.y - sy) <= 1) {
    hurt(g, g.info.monsterDamage * 0.6, "#9db6ff");
    sayOnce(g, "trap-shards", "Star-shard field!", "#ff8a6a");
  }
  t.target = -1;
  t.armedAt = g.now + 700;
}

type TrapHandler = (g: Game, trap: Trap, x: number, y: number) => void;

function warnTrap(g: Game, trap: Trap) {
  sayOnce(g, `trap-${trap.key}`, `${trapName(trap.key)}!`, "#ff8a6a");
}

function playerOn(g: Game, x: number, y: number) {
  return g.player.x === x && g.player.y === y;
}

function stepSpikes(g: Game, trap: Trap, x: number, y: number) {
  if (!playerOn(g, x, y) || g.now < trap.armedAt) return;
  trap.armedAt = g.now + 2500;
  trap.firedAt = g.now;
  burst(g, (x + 0.5) * T, (y + 0.5) * T + 6, "#d6d0c4", 8, 1.4);
  hurt(g, g.info.monsterDamage * 0.5);
  warnTrap(g, trap);
}

function primeTrap(g: Game, trap: Trap, x: number, y: number) {
  if (!playerOn(g, x, y) || trap.sprung) return;
  const rune = trap.key === "rune";
  trap.sprung = true;
  trap.fireAt = g.now + (rune ? 900 : 700);
  say(g, (x + 0.5) * T, (y + 0.5) * T - 10, rune ? "The glyph flares!" : "*snap*", "#ffb347", 900);
  g.sfx.push("break");
}

function stepBones(g: Game, trap: Trap, x: number, y: number) {
  const p = g.player;
  if (trap.sprung || Math.abs(p.x - x) > 1 || Math.abs(p.y - y) > 1 || hasLivingWyrm(g)) return;
  trap.sprung = true;
  trap.firedAt = g.now;
  tell(g, "The bones rattle. Something heard that.", "#e8dcc0");
  g.sfx.push("clang");
  spawn(g, true);
  spawn(g, true);
}

function stepMagma(g: Game, trap: Trap, x: number, y: number) {
  if (!playerOn(g, x, y) || g.now < trap.armedAt) return;
  trap.armedAt = g.now + 600;
  hurt(g, g.info.monsterDamage * 0.2, "#ff8a2a", "fire");
  if (ignitePlayer(g, 1500)) sayOnce(g, "trap-magma", "The crust is burning through your boots!", "#ff8a2a");
}

function stepVent(g: Game, trap: Trap, x: number, y: number) {
  const cycle = trapCycle(g, trap);
  if (!cycle?.active) return;
  if (trap.key === "frost") return stepFrostVent(g, trap, cycle.n);
  if (cycle.n === trap.hitCycle) return;

  const p = g.player;
  const caught =
    trap.key === "draft" ? Math.abs(p.x - x) <= 3 && Math.abs(p.y - y) <= 2 : p.x === x && p.y <= y && p.y >= y - 2;
  if (!caught) return;

  trap.hitCycle = cycle.n;
  if (trap.key === "geyser") {
    ignitePlayer(g, 3000);
    hurt(g, g.info.monsterDamage * 0.5, "#ff8a2a", "fire");
  } else {
    g.dimUntil = g.now + DIM_MS;
    tell(g, "Your lantern gutters!", "#c9b8ff");
  }
  warnTrap(g, trap);
}

const TRAP_HANDLERS: Record<TrapKey, TrapHandler> = {
  spikes: stepSpikes,
  tripwire: primeTrap,
  rune: primeTrap,
  bones: stepBones,
  magma: stepMagma,
  shards: stepShards,
  frost: stepVent,
  draft: stepVent,
  geyser: stepVent,
};

export function stepTraps(g: Game) {
  if (g.camp || g.asleep) return;
  for (const trap of g.traps) {
    const x = trap.i % g.W;
    const y = Math.floor(trap.i / g.W);
    if (trap.key !== "shards" && trap.fireAt && g.now >= trap.fireAt) {
      springLater(g, trap, x, y);
      warnTrap(g, trap);
    } else {
      TRAP_HANDLERS[trap.key](g, trap, x, y);
    }
  }
}
