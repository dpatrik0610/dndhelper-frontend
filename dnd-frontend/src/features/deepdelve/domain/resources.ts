import type { MiningConfig } from "@features/deepdelve/api/types";
import { alloyIcon, COIN, MATERIALS } from "@features/deepdelve/art/materials";
import { oreIcon } from "@features/deepdelve/render/sprites";

export const resourceOf = (config: MiningConfig, key: string) => {
  if (key === "coins") return { name: "coins", grid: COIN, special: false };
  const i = config.ores.findIndex((o) => o.key === key);
  if (i >= 0) return { name: config.ores[i].name, grid: oreIcon(i), special: false };
  const a = config.alloys?.find((x) => x.key === key);
  if (a) return { name: a.name, grid: alloyIcon(a.tier, a.color), special: true };
  const m = MATERIALS[key];
  return { name: m?.name ?? key, grid: m?.grid ?? oreIcon(0), special: true };
};
