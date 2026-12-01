import type { MiningConfig, MiningState, OreCounts } from "@features/deepdelve/api/types";
import { type Goal, goalResources, goalsFor, pickGoal, progress } from "@features/deepdelve/domain/goals";
import { setPinnedGoal, usePinnedGoal } from "@features/deepdelve/ui/usePinnedGoal";
import { canAfford } from "@features/deepdelve/domain/progression";
import { Cost } from "@features/deepdelve/ui/menu/Cost";
import { PanelHead } from "@features/deepdelve/ui/menu/PanelHead";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

const GOAL_PLACE: Record<Goal["kind"], string> = { gear: "Thora's smithy", forge: "the forge", pet: "Pip's stall" };

export function NextGoal({
  config,
  state,
  satchel,
  onClose,
}: {
  config: MiningConfig;
  state: MiningState;
  satchel: OreCounts;
  onClose: () => void;
}) {
  const pinned = usePinnedGoal();
  const resources = goalResources(state, satchel);
  const goal = pickGoal(goalsFor(config, state), resources, pinned);
  if (!goal) return null;
  const ready = canAfford(goal.cost, resources);
  const banked = canAfford(goal.cost, goalResources(state));
  return (
    <div className={`${styles.block} ${styles.hudPanel} ${styles.goalCard}`}>
      <PanelHead title={goal.id === pinned ? "Tracking" : "Next goal"} onClose={onClose} />
      <div className={styles.barHead}>
        <b className={styles.pixel}>{goal.name}</b>
        <span className={styles.barText}>{Math.floor(progress(goal.cost, resources) * 100)}%</span>
      </div>
      <div className={styles.bar}>
        <div
          className={`${styles.satchelFill} ${ready ? styles.goalReady : ""}`}
          style={{ width: `${progress(goal.cost, resources) * 100}%` }}
        />
      </div>
      <Cost cost={goal.cost} ores={resources} config={config} />
      {ready && (
        <span className={styles.goalNote}>
          {banked
            ? `Ready! Visit ${GOAL_PLACE[goal.kind]}.`
            : `Ready! Bank your satchel, then visit ${GOAL_PLACE[goal.kind]}.`}
        </span>
      )}
      {goal.id === pinned && (
        <button type="button" className={`glass-btn-secondary ${styles.actBtn}`} onClick={() => setPinnedGoal(null)}>
          Stop tracking
        </button>
      )}
    </div>
  );
}
