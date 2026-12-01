import { MAGMA_CORE, MATERIALS } from "@features/deepdelve/art/materials";
import type { Grid } from "@features/deepdelve/art/pixel";
import { bombSprite, chartSprite, oilSprite, potionSprite, scrollSprite } from "@features/deepdelve/art/supplies";
import { TORCH } from "@features/deepdelve/render/terrain";

export const WARE_ART: Record<string, () => Grid> = {
  firebolt: () => scrollSprite(),
  fireball: () => scrollSprite(true),
  potion: potionSprite,
  bomb: bombSprite,
  torch: () => TORCH[1],
  chart: chartSprite,
  oil: oilSprite,
  [MAGMA_CORE]: () => MATERIALS[MAGMA_CORE].grid,
};

export const MOSS_ONLY = new Set(["chart", "oil", MAGMA_CORE]);

export const SPELLS = new Set(["firebolt", "fireball"]);

export const SELL_STEPS = [1, 10, 100];
