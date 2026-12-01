import type { MiningConfig, MiningState, OreCounts } from "@features/deepdelve/api/types";
import type { Goal } from "@features/deepdelve/domain/goals";

export type MenuProps = { config: MiningConfig; state: MiningState; onState: (s: MiningState) => void };

export interface TripReport {
  fainted: boolean;
  haul: OreCounts;
  fresh: string[];
  ready: Goal[];
}
