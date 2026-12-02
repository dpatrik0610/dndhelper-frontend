import type { MiningConfig, MiningState } from "@features/deepdelve/api/types";
import { MATERIALS } from "@features/deepdelve/art/materials";
import { oreIcon } from "@features/deepdelve/art/mineTiles";
import { compact } from "@features/deepdelve/domain/progression";
import { resourceOf } from "@features/deepdelve/domain/resources";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { Tooltip } from "@mantine/core";

export function OrePouch({ config, state }: { config: MiningConfig; state: MiningState }) {
  return (
    <div className={styles.pouch}>
      {config.ores.map((o, i) => {
        const known = !!state.mined[o.key];
        return (
          <Tooltip
            key={o.key}
            multiline
            w={240}
            withArrow
            label={
              known
                ? `${o.lore} Mined so far: ${compact(state.mined[o.key])}.`
                : `Unknown ore, found from depth ${Math.floor(i / 2) + 1}.`
            }
          >
            <div className={`${styles.oreCell} ${known ? "" : styles.oreUnknown}`}>
              <MaterialSprite art={oreIcon(i)} />
              <span className={styles.oreName}>{known ? o.name : "???"}</span>
              <span className={styles.oreCount}>{compact(state.ores[o.key] ?? 0)}</span>
            </div>
          </Tooltip>
        );
      })}
      {(config.alloys ?? []).map((a) =>
        state.ores[a.key] ? (
          <Tooltip
            key={a.key}
            multiline
            w={240}
            withArrow
            label={`${a.lore} Smelted at the forge for tier ${a.tier} gear.`}
          >
            <div className={`${styles.oreCell} ${styles.oreSpecial}`}>
              <MaterialSprite art={resourceOf(config, a.key).art} />
              <span className={styles.oreName}>{a.name}</span>
              <span className={styles.oreCount}>{compact(state.ores[a.key] ?? 0)}</span>
            </div>
          </Tooltip>
        ) : null,
      )}
      {Object.entries(MATERIALS).map(([key, m]) =>
        state.ores[key] ? (
          <Tooltip key={key} multiline w={240} withArrow label={m.lore}>
            <div className={`${styles.oreCell} ${styles.oreSpecial}`}>
              <MaterialSprite art={resourceOf(config, key).art} />
              <span className={styles.oreName}>{m.name}</span>
              <span className={styles.oreCount}>{compact(state.ores[key] ?? 0)}</span>
            </div>
          </Tooltip>
        ) : null,
      )}
    </div>
  );
}
