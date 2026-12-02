import type { MiningConfig, OreCounts } from "@features/deepdelve/api/types";
import { compact } from "@features/deepdelve/domain/progression";
import { resourceOf } from "@features/deepdelve/domain/resources";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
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
            <MaterialSprite art={r.art} />
            {format(Math.min(have, need))} / {format(need)} {r.name}
          </span>
        );
      })}
    </div>
  );
}
