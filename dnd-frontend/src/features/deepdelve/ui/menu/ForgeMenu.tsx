import { smeltAlloy, upgradeForge } from "@features/deepdelve/api/client";
import type { ForgeInfo } from "@features/deepdelve/api/types";
import { forgeArt } from "@features/deepdelve/art/buildings/sprites";
import { alloyIcon } from "@features/deepdelve/art/materials";
import { shopIcon } from "@features/deepdelve/art/shopSprites";
import { forgeUpgradeCost, goalResources, nextGearCost } from "@features/deepdelve/domain/goals";
import { canAfford, compact, forgedOf } from "@features/deepdelve/domain/progression";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { Cost } from "@features/deepdelve/ui/menu/Cost";
import { PinButton } from "@features/deepdelve/ui/menu/PinButton";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { IconArrowRight, IconLock } from "@tabler/icons-react";
import type { CSSProperties } from "react";

function ForgeCard({ forge, upgrade = false, alloy }: { forge: ForgeInfo; upgrade?: boolean; alloy?: string }) {
  return (
    <div className={`${styles.gearCard} ${upgrade ? styles.gearNext : ""}`}>
      <span className={styles.gearTag}>{upgrade ? "Upgrade" : "Now"}</span>
      <RasterPreview art={forgeArt(forge.level)} label={forge.name} />
      <b className={styles.gearName}>{forge.name}</b>
      <span className={styles.tier}>Level {forge.level}</span>
      <span className={styles.dim}>Gear up to tier {forge.maxTier}</span>
      {forge.discount > 0 && <span className={styles.dim}>{Math.round(forge.discount * 100)}% off gear recipes</span>}
      {alloy && <span className={styles.dim}>Unlocks {alloy} smelting</span>}
    </div>
  );
}

export function ForgeMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useMenuAction(onState);
  const forge = config.forges[state.forgeLevel - 1];
  const nextForge = config.forges[state.forgeLevel];
  const upgradeCost = nextForge ? forgeUpgradeCost(nextForge) : null;
  const resources = goalResources(state);
  const nextAlloy = config.alloys?.find((a) => a.tier === nextForge?.maxTier);
  const tiers = forgedOf(state);
  const wanted = (key: string) =>
    config.slots.reduce((n, slot) => {
      const next = slot.tiers[(tiers[slot.key] ?? 0) + 1];
      return n + (nextGearCost(config, forge, next)?.[key] ?? 0);
    }, 0);
  return (
    <>
      <div className={styles.forgeUpgrade}>
        <div className={styles.compare}>
          <ForgeCard forge={forge} />
          {nextForge ? (
            <>
              <IconArrowRight size={22} className={styles.compareArrow} aria-hidden />
              <ForgeCard forge={nextForge} upgrade alloy={nextAlloy?.name} />
            </>
          ) : (
            <span className={styles.dim}>The hottest fire there is.</span>
          )}
        </div>
        {upgradeCost && (
          <>
            <Cost cost={upgradeCost} ores={resources} config={config} />
            <div className={styles.btnRow}>
              <button
                type="button"
                className={`glass-btn-primary ${styles.actBtn}`}
                disabled={busy || !canAfford(upgradeCost, resources)}
                onClick={() => void run(upgradeForge, (s) => `The ${config.forges[s.forgeLevel - 1].name} is lit`)}
              >
                Rebuild the forge
              </button>
              <PinButton id="forge" />
            </div>
          </>
        )}
      </div>
      <span className={styles.eyebrow}>Alloys</span>
      <span className={styles.dim}>
        From tier 4, every gear recipe uses bars from its own tier alongside raw ore. Many higher tiers also use an
        earlier alloy. Keep some ore from the shallow levels for smelting.
      </span>
      <div className={styles.slots}>
        {(config.alloys ?? []).map((a) => {
          const have = state.ores[a.key] ?? 0;
          const most = Math.min(
            1000,
            ...Object.entries(a.recipe).map(([k, n]) => Math.floor((state.ores[k] ?? 0) / n)),
          );
          const need = wanted(a.key);
          const short = Math.max(0, need - have);
          const locked = a.tier > forge.maxTier;
          const smelt = (n: number) =>
            void run(
              () => smeltAlloy(a.key, n),
              () => `Smelted ${compact(n)} ${a.name}`,
            );
          return (
            <div key={a.key} className={styles.slot}>
              <span className={styles.eyebrow}>Tier {a.tier}</span>
              <div className={styles.forgeHead}>
                <span className={styles.alloyGlow} style={{ "--glow": a.color } as CSSProperties}>
                  <MaterialSprite art={shopIcon(a.key) ?? alloyIcon(a.tier, a.color)} scale={3} label={a.name} />
                </span>
                <div className={styles.forgeInfo}>
                  <b className={styles.pixel}>
                    {a.name} · {compact(have)} bars
                  </b>
                  <span className={styles.dim}>{a.lore}</span>
                  {need > 0 && (
                    <span className={styles.dim}>
                      Your next gear upgrades need {compact(need)}
                      {short > 0 ? `, ${compact(short)} short.` : ". You have enough."}
                    </span>
                  )}
                </div>
              </div>
              {locked ? (
                <div className={styles.dim}>
                  <IconLock size={12} /> Requires forge level {a.tier}.
                </div>
              ) : (
                <>
                  <span className={styles.dim}>One bar takes:</span>
                  <Cost cost={a.recipe} ores={state.ores} config={config} />
                  <div className={styles.btnRow}>
                    {[1, 10].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`glass-btn-secondary ${styles.actBtn}`}
                        disabled={busy || most < n}
                        onClick={() => smelt(n)}
                      >
                        Smelt {n}
                      </button>
                    ))}
                    {short > 0 && (
                      <button
                        type="button"
                        className={`glass-btn-primary ${styles.actBtn}`}
                        disabled={busy || most < short}
                        onClick={() => smelt(short)}
                      >
                        Smelt what's needed ({compact(short)})
                      </button>
                    )}
                    <button
                      type="button"
                      className={`glass-btn-secondary ${styles.actBtn}`}
                      disabled={busy || most < 1}
                      onClick={() => smelt(most)}
                    >
                      Smelt all ({compact(most)})
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
