import type { Game } from "@features/deepdelve/engine/model";

export const T = 16;

export const OPEN = 46;

export const BEDROCK = 35;

export const SEAL = 61;

export const STONE = 48;

export const ORE0 = 65;

export const LEDGER = 42;

export const CHEST = 36;

export const MIMIC = 38;

export const IRON_CHEST = 43;

export const GILDED_CHEST = 94;

export const GEODE = 37;

export const GEODE_SHELL = 58;

export const GEODE_SHAPE: [number, number][] = [];

for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) GEODE_SHAPE.push([x, y]);

export const DIAMOND_CELL = 64;

export const CHESTS = [CHEST, IRON_CHEST, GILDED_CHEST];

export const isChest = (c: number) => c === MIMIC || CHESTS.includes(c);

export const isGeode = (c: number) => c === GEODE || c === GEODE_SHELL;

const MOTHERLODE_RADIUS = 4.5;

const HUM_RADIUS = 12;

export const rand = () => Math.random();

export const cellAt = (g: Game, x: number, y: number) =>
  x < 0 || y < 0 || x >= g.W || y >= g.H ? BEDROCK : g.map[y * g.W + x];

export const isOpen = (g: Game, x: number, y: number) => cellAt(g, x, y) === OPEN;

export const oreOf = (c: number) => (c >= ORE0 && c < ORE0 + 20 ? c - ORE0 : -1);

export const bombHitsOf = (g: Game, cell: number) => g.oreBombHits?.[oreOf(cell)] ?? 1;

export function geodeCenter(g: Game, i: number) {
  if (g.map[i] !== GEODE_SHELL) return i;
  const x = i % g.W;
  const y = Math.floor(i / g.W);
  for (const [dx, dy] of GEODE_SHAPE) if (cellAt(g, x + dx, y + dy) === GEODE) return i + dy * g.W + dx;
  return i;
}

export const OUTCLASS_TIERS = 3;

export const minSwings = (c: number, pickTier: number, depth: number) =>
  (isGeode(c)
    ? 9
    : c === STONE
      ? 2
      : c === CHEST || c === IRON_CHEST || c === LEDGER
        ? 4
        : c === GILDED_CHEST || c === SEAL || c === DIAMOND_CELL
          ? 5
          : 3) - (pickTier - (depth - 1) >= OUTCLASS_TIERS ? 1 : 0);

export const hpOf = (g: Game, c: number) =>
  c === STONE
    ? g.info.stoneHp
    : c === SEAL
      ? g.info.sealHp
      : c === LEDGER
        ? g.info.stoneHp * 6
        : c === CHEST || c === MIMIC
          ? g.info.stoneHp * 3
          : c === IRON_CHEST
            ? g.info.stoneHp * 4
            : c === GILDED_CHEST
              ? g.info.stoneHp * 6
              : isGeode(c)
                ? g.info.stoneHp * 12
                : c === DIAMOND_CELL
                  ? g.info.stoneHp * 8
                  : oreOf(c) >= 0
                    ? g.oreHp[oreOf(c)]
                    : Number.POSITIVE_INFINITY;

const distTo = (g: Game, i: number, x: number, y: number) => Math.hypot((i % g.W) - x, Math.floor(i / g.W) - y);

export const inMotherlode = (g: Game, i: number) =>
  g.motherlode >= 0 && distTo(g, i, g.motherlode % g.W, Math.floor(g.motherlode / g.W)) <= MOTHERLODE_RADIUS;

export const nearMotherlode = (g: Game) =>
  !g.camp && !g.richFound && g.motherlode >= 0 && distTo(g, g.motherlode, g.player.x, g.player.y) <= HUM_RADIUS;
