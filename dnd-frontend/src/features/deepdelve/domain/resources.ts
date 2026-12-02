import type { MiningConfig } from "@features/deepdelve/api/types";
import { alloyIcon, COIN, DIAMOND, MAGMA_CORE, MATERIALS } from "@features/deepdelve/art/materials";
import { DIAMOND_ART, oreIcon } from "@features/deepdelve/art/mineTiles";
import { shopIcon } from "@features/deepdelve/art/shopSprites";

export const resourceOf = (config: MiningConfig, key: string) => {
  if (key === "coins") return { name: "coins", art: COIN, special: false };
  const i = config.ores.findIndex((o) => o.key === key);
  if (i >= 0) return { name: config.ores[i].name, art: oreIcon(i), special: false };
  const a = config.alloys?.find((x) => x.key === key);
  if (a) return { name: a.name, art: shopIcon(a.key) ?? alloyIcon(a.tier, a.color), special: true };
  const m = MATERIALS[key];
  const art = key === DIAMOND ? DIAMOND_ART : key === MAGMA_CORE ? shopIcon("magma-core") : undefined;
  return { name: m?.name ?? key, art: art ?? m?.grid ?? oreIcon(0), special: true };
};
