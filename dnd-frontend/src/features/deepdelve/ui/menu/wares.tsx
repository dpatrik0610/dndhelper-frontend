import { MAGMA_CORE, MATERIALS } from "@features/deepdelve/art/materials";
import { BOMB_ICON, TORCH_ICON } from "@features/deepdelve/art/effectSprites";
import type { MaterialArt } from "@features/deepdelve/art/mineTiles";
import { shopIcon } from "@features/deepdelve/art/shopSprites";
import { bombSprite, chartSprite, oilSprite, potionSprite, scrollSprite } from "@features/deepdelve/art/supplies";
import { TORCH } from "@features/deepdelve/render/terrain";

export const WARE_ART: Record<string, () => MaterialArt> = {
  firebolt: () => shopIcon("firebolt") ?? scrollSprite(),
  fireball: () => shopIcon("fireball") ?? scrollSprite(true),
  potion: () => shopIcon("potion") ?? potionSprite(),
  bomb: () => BOMB_ICON ?? bombSprite(),
  torch: () => TORCH_ICON ?? TORCH[1],
  chart: () => shopIcon("chart") ?? chartSprite(),
  oil: () => shopIcon("oil") ?? oilSprite(),
  [MAGMA_CORE]: () => shopIcon("magma-core") ?? MATERIALS[MAGMA_CORE].grid,
};

export const MOSS_ONLY = new Set(["chart", "oil", MAGMA_CORE]);

export const SPELLS = new Set(["firebolt", "fireball"]);

export const SELL_STEPS = [1, 10, 100];
