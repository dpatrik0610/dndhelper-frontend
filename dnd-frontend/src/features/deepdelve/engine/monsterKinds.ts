import type { Game, Monster, Player } from "@features/deepdelve/engine/model";
import { BEDROCK, cellAt, isOpen, SEAL } from "@features/deepdelve/engine/tiles";

export const MIMIC_KIND = 11;

export const DUERGAR_KIND = 6;

export const GRAB_NEED = 10;

export const GRAB_MS = 6000;

export const GRAB_BITE_MS = 1000;

export const CUBE_KIND = 8;

export const SALAMANDER_KIND = 7;

export const CUBE_GENS = 2;

type Kind = {
  hp: number;
  dmg: number;
  move: number;
  windup: number;
  poise: number;
  ward?: number;
  tunnel?: boolean;
  fireResist?: boolean;
};

export const KINDS: Record<number, Kind> = {
  1: { hp: 0.8, dmg: 0.8, move: 150, windup: 420, poise: 1 },
  2: { hp: 1, dmg: 1.15, move: 520, windup: 400, poise: 1, tunnel: true },
  3: { hp: 0.9, dmg: 1, move: 340, windup: 380, poise: 1 },
  4: { hp: 1.1, dmg: 1, move: 480, windup: 380, poise: 2 },
  5: { hp: 0.8, dmg: 1, move: 300, windup: 340, poise: 1 },
  [DUERGAR_KIND]: { hp: 1.2, dmg: 1.3, move: 420, windup: 340, poise: 2, ward: 2 },
  7: { hp: 1.1, dmg: 1.1, move: 400, windup: 300, poise: 2 },
  8: { hp: 1.6, dmg: 1.6, move: 800, windup: 440, poise: 3 },
  9: { hp: 2.6, dmg: 1.2, move: 560, windup: 300, poise: 2, tunnel: true, fireResist: true },
  10: { hp: 2, dmg: 1.6, move: 520, windup: 320, poise: 3 },
  11: { hp: 5, dmg: 1.5, move: 430, windup: 360, poise: 99 },
  12: { hp: 90, dmg: 3, move: 620, windup: 700, poise: 99 },
  13: { hp: 1, dmg: 1, move: 340, windup: 650, poise: 2 },
};

export const ELEMENTAL_KIND = 13;

export const ELEMENTAL_SHARE = 0.4;

export const BREATH_RANGE = 3;

export const BREATH_MS = 450;

export const BREATH_EVERY = 2200;

export const BREATH_BURN_MS = 3000;

export const BREATH_EMBER_MS = 1500;

export const breathCells = (g: Game, m: Monster, dir = m.breathDir) => {
  const out: number[] = [];
  for (let k = 1; k <= BREATH_RANGE; k++) {
    if (!isOpen(g, m.x + dir * k, m.y)) break;
    out.push(m.y * g.W + m.x + dir * k);
  }
  return out;
};

export const WYRM_KIND = 12;

export const WYRM_W = 4;

export const WYRM_H = 3;

export const WYRM_WAKE = 14;

export const WYRM_SPIT_RANGE = 16;

export const WYRM_SPIT_EVERY = 3200;

export const WYRM_SPIT_WINDUP = 800;

export const WYRM_SPIT_SPEED = 0.009;

export const WYRM_SPIT_SHARE = 0.6;

export const WYRM_BITE_EVERY = 1500;

export const isWyrm = (m: Monster) => m.kind === WYRM_KIND;

export const hasLivingWyrm = (g: Game) => g.monsters.some((m) => isWyrm(m) && m.hp > 0);

export const MONSTER_SCALE: Partial<Record<number, number>> = { 8: 2, 9: 2, 10: 3 };

export const MAGMA_WORM_LENGTH = 5;

export const MAGMA_WORM_RANGE = 18;

export const MAGMA_WORM_BURN_MS = 3000;

export const CARDINAL_STEPS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

export const magmaWormParts = (m: Monster) => [m, ...(m.wormBody ?? [])];

export const tallOf = (m: Monster) => {
  if (isWyrm(m)) return WYRM_H;
  const k = MONSTER_SCALE[m.kind];
  return k ? Math.max(1, Math.round(k * 0.7 ** (m.gen || 0))) : 1;
};

export const cellsOf = (m: Monster, x = m.x, y = m.y): [number, number][] => {
  if (m.wormBody) return magmaWormParts(m).map((part) => [part.x, part.y]);
  if (!isWyrm(m)) return Array.from({ length: tallOf(m) }, (_, k) => [x, y - k]);
  const out: [number, number][] = [];
  for (let dy = 0; dy < WYRM_H; dy++) for (let dx = 0; dx < WYRM_W; dx++) out.push([x + dx, y - dy]);
  return out;
};

export const occupies = (m: Monster, x: number, y: number) => cellsOf(m).some(([cx, cy]) => cx === x && cy === y);

export const SKITTER_KIND = 1;

export const KOBOLD_KIND = 2;

export const SALAMANDER_TRAIL_MS = 3000;

export const ENGULF_MS = 1000;

export const ENGULF_GRACE_MS = 2000;

export const XORN_KIND = 9;

export const GOLEM_KIND = 10;

export const SLAM_RANGE = 3;

export const SLAM_WINDUP_MS = 900;

export const SLAM_EVERY_MS = 5000;

export const SKITTER_CHANCE = 0.35;

export const RARE_CHANCE = 0.12;

export const ROT_RANGE = 2;

export const POISON_MS = 5000;

export const POISON_TICK_MS = 800;

export const SKELETON_KIND = 4;

export const isZombie = (m: Monster) => m.rare && m.kind === SKELETON_KIND;

export const isUndeadDuergar = (m: Monster) => m.rare && m.kind === DUERGAR_KIND;

export const DUERGAR_LIFESTEAL = 0.5;

export const NECROTIC_AURA_RADIUS = 2.5;

export const NECROTIC_AURA_TICK_MS = 1100;

export const NECROTIC_AURA_COLOR = "#71ef8b";

export const LOB_WINDUP_MS = 650;

export const LOB_FIRST_MS = 2500;

export const LOB_EVERY_MS = 9000;

export const LOB_MIN = 2;

export const LOB_RANGE = 8;

export const LOB_GRAVITY = 0.000016;

export const LOB_SHARE = 0.7;

export const LOB_RADIUS = 1.4;

export const LOB_CHIP = 0.5;

export const throws = (m: Monster) => m.kind === SKELETON_KIND && !isZombie(m);

export const exposedWormPart = (g: Game, pos: { x: number; y: number }) =>
  isOpen(g, Math.round(pos.x), Math.round(pos.y));

export const wormCanEnter = (g: Game, x: number, y: number) => {
  const c = cellAt(g, x, y);
  return c !== BEDROCK && c !== SEAL;
};

export const touches = (p: Pick<Player, "x" | "y">, x: number, y: number) =>
  (Math.abs(x - p.x) <= 1 && (y === p.y || y === p.y - 1)) || (x === p.x && (y === p.y + 1 || y === p.y - 2));

export const reaches = (p: Player, m: Monster, dir?: number) => {
  if (dir === undefined) return touches(p, m.x, m.y);
  const dx = m.x - p.x;
  return (m.y === p.y || m.y === p.y - 1) && (dx === dir || dx === 0);
};

export const liveMonsters = (g: Game) => g.monsters.filter((m) => !m.leaving && m.hp > 0);
