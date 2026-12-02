import { gearAtlas, watchGearAtlas } from "@features/deepdelve/art/delver/gearAtlas";
import { item } from "@features/deepdelve/art/gear";
import { useSyncExternalStore } from "react";

export function useGearArt() {
  const atlas = useSyncExternalStore(watchGearAtlas, gearAtlas, () => undefined);
  return atlas?.item ?? item;
}
