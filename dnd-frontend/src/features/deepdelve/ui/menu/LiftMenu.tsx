import { descend } from "@features/deepdelve/api/client";
import type { MiningState } from "@features/deepdelve/api/types";
import { ENEMIES } from "@features/deepdelve/art/enemies";
import { itemName } from "@features/deepdelve/domain/gear";
import { NPCS } from "@features/deepdelve/art/npcs";
import { PAGES, wickLines } from "@features/deepdelve/domain/story";
import { oreIcon } from "@features/deepdelve/art/mineTiles";
import { LedgerPage } from "@features/deepdelve/ui/menu/LedgerPage";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { Tooltip } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import { useState } from "react";

function Wick({ state }: { state: MiningState }) {
  const [line] = useState(() => {
    const lines = wickLines(state);
    return lines[Math.floor(Math.random() * lines.length)];
  });
  const [page, setPage] = useState<number | null>(null);
  const found = new Set(state.pages);
  return (
    <div className={styles.wick}>
      <RasterPreview art={NPCS.wick} label={NPCS.wick.name} scale={3} />
      <div className={styles.wickBody}>
        <p className={styles.wickLine}>
          <b className={styles.pixel}>Old Wick:</b> "{line}"
        </p>
        <div className={styles.ledgerRow}>
          <span className={styles.petMeta}>
            The foreman's ledger · {found.size} / {PAGES.length}
          </span>
          {PAGES.map((_, i) => {
            const n = i + 1;
            const has = found.has(n);
            return (
              <Tooltip key={n} label={has ? `Page ${n}` : `Lost somewhere in depth ${n}`} withArrow>
                <button
                  type="button"
                  className={`${styles.pageBtn} ${page === n ? styles.pageOpen : ""}`}
                  disabled={!has}
                  aria-label={has ? `Read page ${n}` : `Page ${n}, not found yet`}
                  onClick={() => setPage(page === n ? null : n)}
                >
                  {has ? n : "?"}
                </button>
              </Tooltip>
            );
          })}
        </div>
        {page && <LedgerPage n={page} />}
      </div>
    </div>
  );
}

export function LiftMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useMenuAction(onState);
  return (
    <>
      <Wick state={state} />
      <div className={styles.depths}>
        {config.depths.map((d) => {
          const locked = d.number > state.deepestDepth;
          const foe = ENEMIES[d.number - 1];
          return (
            <button
              key={d.number}
              type="button"
              className={`${styles.depthCard} ${locked ? styles.locked : ""}`}
              disabled={locked || busy}
              onClick={() => void run(() => descend(d.number), undefined, "lift")}
            >
              <span className={styles.depthNum}>{locked ? <IconLock size={14} /> : d.number}</span>
              <span className={styles.depthInfo}>
                <b>{d.name}</b>
                <span>
                  {locked
                    ? `Break the seal at depth ${d.number - 1} with a ${itemName("pickaxe", d.number - 1)}`
                    : `${foe.name} · ${config.ores[2 * d.number - 2].name}, ${config.ores[2 * d.number - 1].name}`}
                </span>
              </span>
              <span className={styles.depthOres}>
                <MaterialSprite art={oreIcon(2 * d.number - 2)} />
                <MaterialSprite art={oreIcon(2 * d.number - 1)} />
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
