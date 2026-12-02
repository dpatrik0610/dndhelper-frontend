import type { MiningConfig, MiningState } from "@features/deepdelve/api/types";
import { compact } from "@features/deepdelve/domain/progression";
import { OVERLOADED } from "@features/deepdelve/engine/playerMotion";
import type { MiningTripSession } from "@features/deepdelve/play/useMiningTrip";
import { oreIcon } from "@features/deepdelve/art/mineTiles";
import { DropOre } from "@features/deepdelve/ui/LootPile";
import { Purse } from "@features/deepdelve/ui/menu/Purse";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

interface DelveSatchelProps {
  config: MiningConfig;
  state: MiningState;
  session: Pick<MiningTripSession, "depth" | "satchel" | "onDrop" | "trip">;
  carried: number;
  maxCarry: number;
  open: boolean;
  toggle: () => void;
  close: () => void;
}

export function DelveSatchel({ config, state, session, carried, maxCarry, open, toggle, close }: DelveSatchelProps) {
  const { depth, satchel, onDrop, trip } = session;
  const full = carried > state.stats.capacity;
  return (
    <div className={styles.hudLeft}>
      <span className={styles.hudTitle}>
        {trip ? `Depth ${depth} · ${config.depths[depth - 1]?.name ?? ""}` : "Camp · Saltbell Isle"}
      </span>
      {!trip && <Purse coins={state.coins} />}
      {trip && (
        <>
          <div className={styles.hudRow}>
            <span className={styles.hudLabel}>Satchel</span>
            <div className={`${styles.bar} ${styles.grow}`}>
              <div
                className={`${styles.satchelFill} ${full ? styles.satchelFull : ""}`}
                style={{ width: `${Math.min(1, carried / state.stats.capacity) * 100}%` }}
              />
            </div>
            <span className={styles.barText}>
              {compact(carried)} / {compact(state.stats.capacity)}
            </span>
          </div>
          {full && (
            <span className={styles.encumbered}>
              Encumbered: the more you carry, the slower you go.{" "}
              {carried - state.stats.capacity >= (maxCarry - state.stats.capacity) * OVERLOADED
                ? "Overloaded: no jumping or dashing."
                : `Past ${compact(Math.ceil(state.stats.capacity + (maxCarry - state.stats.capacity) * OVERLOADED))} you can't jump.`}{" "}
              {carried >= maxCarry ? "Can't carry more." : `Max ${compact(maxCarry)}.`}
            </span>
          )}
          <div className={styles.satchelList}>
            {Object.entries(satchel)
              .filter(([, n]) => n > 0)
              .map(([key, n]) => {
                const i = config.ores.findIndex((o) => o.key === key);
                return (
                  <span key={key} className={styles.satchelItem} title={config.ores[i]?.name}>
                    <MaterialSprite art={oreIcon(i)} />
                    {compact(n)}
                  </span>
                );
              })}
          </div>
          {carried > 0 && (
            <button
              type="button"
              className={`glass-btn-secondary ${styles.hudBtn} ${styles.hudLeftAct}`}
              aria-pressed={open}
              onClick={toggle}
            >
              {open ? "Hide drop ore" : "Drop ore"}
            </button>
          )}
          {open && carried > 0 && (
            <div className={`${styles.hudLeftAct} ${styles.hudLeftPanel}`}>
              <DropOre
                config={config}
                satchel={satchel}
                capacity={state.stats.capacity}
                onDrop={onDrop}
                onClose={close}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
