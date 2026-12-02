import type { MiningConfig, OreCounts } from "@features/deepdelve/api/types";
import { compact, fillUpTo, total } from "@features/deepdelve/domain/progression";
import { oreIcon } from "@features/deepdelve/art/mineTiles";
import { PanelHead } from "@features/deepdelve/ui/menu/PanelHead";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { useState } from "react";

export function LootPile({
  config,
  pile,
  carried,
  capacity,
  maxCarry,
  onTake,
  onClose,
}: {
  config: MiningConfig;
  pile: OreCounts;
  carried: number;
  capacity: number;
  maxCarry: number;
  onTake: (take: OreCounts) => Promise<void>;
  onClose: () => void;
}) {
  const order = config.ores.map((o) => o.key).reverse();
  const fits = () => fillUpTo(pile, order, capacity - carried);
  const [take, setTake] = useState<OreCounts>(fits);
  const [busy, setBusy] = useState(false);
  const after = carried + total(take);
  const over = after > maxCarry;
  const heavy = after > capacity;
  const keys = order.filter((k) => (pile[k] ?? 0) > 0);

  const submit = async () => {
    setBusy(true);
    try {
      await onTake(take);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.hudPanel} aria-label="Loot pile">
      <PanelHead title="Loot that didn't fit" onClose={onClose} />
      <span className={styles.dim}>
        Your satchel was nearly full, so this was set aside. Take as much as you like; whatever you leave is gone when
        you ride up.
      </span>
      {keys.map((key) => {
        const i = config.ores.findIndex((o) => o.key === key);
        const have = pile[key] ?? 0;
        const n = take[key] ?? 0;
        return (
          <label key={key} className={styles.pileRow}>
            <MaterialSprite art={oreIcon(i)} />
            <span className={styles.pileName}>{config.ores[i]?.name ?? key}</span>
            <input
              type="range"
              min={0}
              max={have}
              value={n}
              className={styles.pileRange}
              aria-label={`Take ${config.ores[i]?.name ?? key}`}
              onChange={(e) => setTake({ ...take, [key]: Number(e.currentTarget.value) })}
            />
            <span className={styles.pileCount}>
              {compact(n)} / {compact(have)}
            </span>
          </label>
        );
      })}
      <span className={over ? styles.pileOver : heavy ? styles.encumbered : styles.dim}>
        Satchel after: {compact(after)} / {compact(capacity)}
        {over ? ` · more than you can carry (${compact(maxCarry)})` : heavy ? " · Encumbered" : ""}
      </span>
      <div className={styles.btnRow}>
        <button
          type="button"
          className={`glass-btn-secondary ${styles.actBtn}`}
          disabled={busy}
          onClick={() => setTake(fits())}
        >
          What fits
        </button>
        <button
          type="button"
          className={`glass-btn-secondary ${styles.actBtn}`}
          disabled={busy}
          onClick={() => setTake(fillUpTo(pile, order, maxCarry - carried))}
        >
          All I can carry
        </button>
      </div>
      <div className={styles.btnRow}>
        <button
          type="button"
          className={`glass-btn-primary ${styles.actBtn}`}
          disabled={busy || over || total(take) === 0}
          onClick={() => void submit()}
        >
          Take {compact(total(take))}
        </button>
        <button type="button" className={`glass-btn-secondary ${styles.actBtn}`} disabled={busy} onClick={onClose}>
          Leave it
        </button>
      </div>
    </section>
  );
}

export function DropOre({
  config,
  satchel,
  capacity,
  onDrop,
  onClose,
}: {
  config: MiningConfig;
  satchel: OreCounts;
  capacity: number;
  onDrop: (drop: OreCounts) => Promise<void>;
  onClose: () => void;
}) {
  const cheapest = config.ores.map((o) => o.key);
  const keys = [...cheapest].reverse().filter((k) => (satchel[k] ?? 0) > 0);
  const [drop, setDrop] = useState<OreCounts>({});
  const [busy, setBusy] = useState(false);
  const carried = total(satchel);
  const n = total(drop);

  const submit = async () => {
    setBusy(true);
    try {
      await onDrop(drop);
      setDrop({});
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.hudPanel} aria-label="Drop ore">
      <PanelHead title="Drop ore" onClose={onClose} />
      <span className={styles.dim}>
        Dropped ore goes on your loot pile. Pick it back up any time before you ride up; after that it's gone.
      </span>
      {keys.map((key) => {
        const i = config.ores.findIndex((o) => o.key === key);
        const have = satchel[key] ?? 0;
        const name = config.ores[i]?.name ?? key;
        return (
          <label key={key} className={styles.pileRow}>
            <MaterialSprite art={oreIcon(i)} />
            <span className={styles.pileName}>{name}</span>
            <input
              type="range"
              min={0}
              max={have}
              value={Math.min(have, drop[key] ?? 0)}
              className={styles.pileRange}
              aria-label={`Drop ${name}`}
              onChange={(e) => setDrop({ ...drop, [key]: Number(e.currentTarget.value) })}
            />
            <span className={styles.pileCount}>
              {compact(drop[key] ?? 0)} / {compact(have)}
            </span>
          </label>
        );
      })}
      <span className={carried - n > capacity ? styles.encumbered : styles.dim}>
        Satchel after: {compact(carried - n)} / {compact(capacity)}
      </span>
      <div className={styles.btnRow}>
        {carried > capacity && (
          <button
            type="button"
            className={`glass-btn-secondary ${styles.actBtn}`}
            disabled={busy}
            onClick={() => setDrop(fillUpTo(satchel, cheapest, carried - capacity))}
          >
            Shed the cheapest overflow
          </button>
        )}
        <button
          type="button"
          className={`glass-btn-primary ${styles.actBtn}`}
          disabled={busy || n === 0}
          onClick={() => void submit()}
        >
          Drop {compact(n)}
        </button>
      </div>
    </section>
  );
}
