import { sayOnce } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import type { Game, TorchKind } from "@features/deepdelve/engine/model";
import { blessed, GLOW_BOOST } from "@features/deepdelve/engine/playerEffects";
import {
  CHEST,
  DIAMOND_CELL,
  GEODE,
  GILDED_CHEST,
  IRON_CHEST,
  isOpen,
  LEDGER,
  MIMIC,
} from "@features/deepdelve/engine/tiles";

export const TORCH_LIGHT = 4;
const WISP_LIGHT_BOOST = 1.7;

export const HOLY_TORCH_LIGHT = TORCH_LIGHT * 2;

export const torchRange = (g: Game, at: number) => (g.holyTorches.has(at) ? HOLY_TORCH_LIGHT : TORCH_LIGHT);

export const HOLY_TORCH_COLOR = "#7dd3fc";

export const withinTorchRange = (g: Game, t: number, x: number, y: number) =>
  ((t % g.W) - x) ** 2 + (Math.floor(t / g.W) - y) ** 2 <= torchRange(g, t) ** 2;

const REST_MS = 3000;

export const TORCH_REGEN = 0.03;

export const lightRadius = (g: Game) => {
  const baseRadius = g.camp
    ? g.stats.light
    : g.stats.light *
      Math.max(0.6, 1 - 0.045 * (g.depth - 1)) *
      (g.boons.has("oil") ? 1.5 : 1) *
      (g.now < g.dimUntil ? 0.5 : 1) *
      (blessed(g, "glow") ? GLOW_BOOST : 1);
  return baseRadius * (g.pet?.key === "fox" ? 2 : g.pet?.key === "wisp" ? WISP_LIGHT_BOOST : 1);
};

export const CHARTED = [CHEST, IRON_CHEST, GILDED_CHEST, MIMIC, GEODE, DIAMOND_CELL, LEDGER];

export const LIFT_LIGHT = 5;

export const byLiftTorch = (g: Game, x: number, y: number) =>
  !g.camp && (x - g.liftX - 1) ** 2 + (y - g.liftY + 1) ** 2 <= LIFT_LIGHT * LIFT_LIGHT;

export type Torchlight = "regular" | "holy" | "lift";

export function torchlightAt(g: Game, x: number, y: number): Torchlight | null {
  let light: Torchlight | null = byLiftTorch(g, x, y) ? "lift" : null;
  for (const t of g.torches) {
    if (!withinTorchRange(g, t, x, y)) continue;
    if (g.holyTorches.has(t)) return "holy";
    light ??= "regular";
  }
  return light;
}

export const inTorchlight = (g: Game, x: number, y: number) => torchlightAt(g, x, y) !== null;

export const torchRestUntil = (g: Game) => g.player.lastHurt + REST_MS;

export const torchRestLeft = (g: Game) => Math.max(0, torchRestUntil(g) - g.now);

export function markSeen(g: Game, cx: number, cy: number, r: number) {
  const R = Math.ceil(r);
  for (let y = cy - R; y <= cy + R; y++)
    for (let x = cx - R; x <= cx + R; x++)
      if (x >= 0 && y >= 0 && x < g.W && y < g.H && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) g.seen[y * g.W + x] = 1;
}

export function placeTorch(g: Game, kind: TorchKind = "regular") {
  const p = g.player;
  const i = (p.y - 1) * g.W + p.x;
  if (g.camp || g.torches.has(i) || !isOpen(g, p.x, p.y - 1)) return;
  if (kind === "holy") {
    if (g.holyTorchStock <= 0)
      return sayOnce(g, "holyTorches", "Out of holy torches. Sister Maren sells them at the chapel.", "#7dd3fc");
    g.holyTorchStock--;
    g.holyTorches.add(i);
    g.pending.holyTorches.push(i);
  } else {
    if (g.torchStock <= 0) return sayOnce(g, "torches", "Out of torches. Hesk sells them up at camp.", "#ff8a6a");
    g.torchStock--;
    g.pending.torches.push(i);
  }
  g.torches.add(i);
  g.sfx.push("torch");
  feat(g, "torch");
  markSeen(g, p.x, p.y - 1, torchRange(g, i));
}
