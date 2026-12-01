import type { MiningConfig, OreCounts } from "@features/deepdelve/api/types";
import { compact } from "@features/deepdelve/domain/progression";
import { resourceOf } from "@features/deepdelve/domain/resources";
import { Sprite } from "@features/deepdelve/ui/Sprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

export function Cost({ cost, ores, config }: { cost: OreCounts; ores: OreCounts; config: MiningConfig }) {
  return (
    <div className={styles.costs}>
      {Object.entries(cost).map(([key, need]) => {
        const r = resourceOf(config, key);
        const have = ores[key] ?? 0;
        const format = key === "coins" ? (n: number) => n.toLocaleString("en") : compact;
        return (
          <span
            key={key}
            className={`${styles.cost} ${have >= need ? styles.costOk : ""} ${r.special ? styles.costSpecial : ""}`}
          >
            <Sprite grid={r.grid} scale={1} />
            {format(Math.min(have, need))} / {format(need)} {r.name}
          </span>
        );
      })}
    </div>
  );
}
