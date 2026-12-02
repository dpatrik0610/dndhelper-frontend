import { NPCS } from "@features/deepdelve/art/npcs";
import type { MiningConfig, MiningState, OreCounts } from "@features/deepdelve/api/types";
import { MAGMA_CORE } from "@features/deepdelve/art/materials";
import { potionSprite } from "@features/deepdelve/art/supplies";
import { compact } from "@features/deepdelve/domain/progression";
import { resourceOf } from "@features/deepdelve/domain/resources";
import { MOSS_LINES, WARES } from "@features/deepdelve/domain/story";
import { Coins } from "@features/deepdelve/ui/menu/Coins";
import { Purse } from "@features/deepdelve/ui/menu/Purse";
import { MOSS_ONLY, SELL_STEPS, SPELLS, WARE_ART } from "@features/deepdelve/ui/menu/wares";
import { pushNote } from "@features/deepdelve/ui/notes";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { useState } from "react";

export function TraderMenu({
  config,
  state,
  satchel,
  onTrade,
  onSell,
}: {
  config: MiningConfig;
  state: MiningState;
  satchel: OreCounts;
  onTrade: (item: string) => Promise<void>;
  onSell: (key: string, amount: number) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [line] = useState(() => MOSS_LINES[Math.floor(Math.random() * MOSS_LINES.length)]);
  const wares = Object.entries(state.trip?.wares ?? {}).filter(
    ([k]) => (k !== "firebolt" || !state.firebolt) && (k !== "fireball" || (state.firebolt && !state.fireball)),
  );
  const carried = config.ores.filter((o) => (satchel[o.key] ?? 0) > 0);
  const sell = (key: string, n: number) => attempt(() => onSell(key, n));
  const buy = (item: string) => attempt(() => onTrade(item));
  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      pushNote({ title: "Moss shakes his head", text: (e as Error).message, color: "#ff8a6a" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className={styles.marketHead}>
        <RasterPreview art={NPCS.moss} label={NPCS.moss.name} scale={3} />
        <p className={styles.quote}>{line}</p>
      </div>
      <div className={styles.traderHead}>
        <Purse coins={state.coins} />
        <span className={styles.eyebrow}>Sell from your satchel</span>
        <span className={styles.dim}>
          Moss pays {Math.round(config.mossBuys * 100)}% of the camp price, and it lightens your load on the spot.
        </span>
      </div>
      {carried.length ? (
        <div className={styles.sellList}>
          {carried.map((o) => {
            const have = satchel[o.key] ?? 0;
            const price = Math.max(1, Math.floor((state.prices[o.key] ?? 0) * config.mossBuys));
            return (
              <div key={o.key} className={styles.sellRow}>
                <MaterialSprite art={resourceOf(config, o.key).art} />
                <span className={styles.oreName}>{o.name}</span>
                <span className={styles.dim}>
                  {compact(have)} · {compact(price)}c each
                </span>
                <div className={styles.btnRow}>
                  {SELL_STEPS.filter((n) => n < have).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`glass-btn-secondary ${styles.actBtn}`}
                      disabled={busy}
                      onClick={() => void sell(o.key, n)}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`glass-btn-primary ${styles.actBtn}`}
                    disabled={busy}
                    title={`Sell all for ${compact(have * price)} coins`}
                    onClick={() => void sell(o.key, have)}
                  >
                    All · {compact(have * price)}c
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <span className={styles.dim}>Your satchel is empty.</span>
      )}
      <span className={styles.eyebrow}>Wares</span>
      <div className={styles.pets}>
        {wares.map(([key, price]) => {
          const full =
            (key === "potion" && state.potions + (state.greaterPotions ?? 0) >= state.belt) ||
            (key === "torch" && state.torchStock >= config.maxTorchStock);
          const ware = WARES[key];
          return (
            <div key={key} className={`${styles.pet} ${SPELLS.has(key) || MOSS_ONLY.has(key) ? styles.petActive : ""}`}>
              <MaterialSprite
                art={WARE_ART[key]?.() ?? potionSprite()}
                scale={key === "torch" || key === MAGMA_CORE ? 4 : 6}
                label={ware?.name ?? key}
              />
              <div className={styles.petBody}>
                <b className={styles.pixel}>{ware?.name ?? key}</b>
                <span className={styles.dim}>{ware?.blurb}</span>
                {key === "potion" && (
                  <span className={styles.petMeta}>
                    ON YOUR BELT · {state.potions + (state.greaterPotions ?? 0)} / {state.belt}
                  </span>
                )}
                {MOSS_ONLY.has(key) && <span className={styles.petMeta}>ONLY FROM MOSS · ONE PER VISIT</span>}
                {key === "fireball" && <span className={styles.petMeta}>ONLY IN THE FLAMEWELL · LEARNED FOR GOOD</span>}
                <Coins n={price} have={state.coins} />
                <button
                  type="button"
                  className={`glass-btn-primary ${styles.actBtn}`}
                  disabled={busy || full || state.coins < price}
                  onClick={() => void buy(key)}
                >
                  {SPELLS.has(key) ? "Learn it" : full ? "Belt full" : "Buy one"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
