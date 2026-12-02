import { craftGear } from "@features/deepdelve/api/client";
import { useGearArt } from "@features/deepdelve/ui/gear/useGearArt";
import { itemName } from "@features/deepdelve/domain/gear";
import { NPCS } from "@features/deepdelve/art/npcs";
import { GEAR_SLOTS, SETS } from "@features/deepdelve/domain/gear";
import { canAfford, forgedOf, HOLDING_TIER, ownsHolding, statRows } from "@features/deepdelve/domain/progression";
import { Cost } from "@features/deepdelve/ui/menu/Cost";
import { nextGearCost } from "@features/deepdelve/domain/goals";
import { PinButton } from "@features/deepdelve/ui/menu/PinButton";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { Sprite } from "@features/deepdelve/ui/Sprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { IconArrowRight, IconLock } from "@tabler/icons-react";
import type { CSSProperties } from "react";

export function SmithMenu({ config, state, onState }: MenuProps) {
  const item = useGearArt();
  const { busy, run } = useMenuAction(onState);
  const tiers = forgedOf(state);
  const forge = config.forges[state.forgeLevel - 1];
  return (
    <>
      <div className={styles.forgeHead}>
        <RasterPreview art={NPCS.thora} label={NPCS.thora.name} scale={3} />
        <div className={styles.forgeInfo}>
          <b className={styles.pixel}>Thora Anvilsong</b>
          <span className={styles.dim}>
            "Bring me the ore on the list. From tier 4 I'll need bars as well. If the forge can't get hot enough, we'll
            have to rebuild it first."
          </span>
        </div>
      </div>
      <div className={styles.slots}>
        {GEAR_SLOTS.map((key) => {
          const slot = config.slots.find((s) => s.key === key);
          if (!slot) return null;
          const tier = tiers[key];
          const next = slot.tiers[tier + 1];
          const cost = nextGearCost(config, forge, next);
          const capped = !!next && next.tier > forge.maxTier;
          const change = next ? statRows(key, slot.tiers[tier].stats, next.stats) : null;
          const glow = next ? (SETS[next.tier].accent ?? SETS[next.tier].gem ?? SETS[next.tier].base) : undefined;
          return (
            <div key={key} className={styles.slot}>
              <span className={styles.eyebrow}>{slot.noun}</span>
              <div className={styles.compare}>
                <div className={styles.gearCard}>
                  <span className={styles.gearTag}>Now</span>
                  <Sprite grid={item(key, tier)} scale={3} label={itemName(key, tier)} />
                  <b className={styles.gearName}>{itemName(key, tier)}</b>
                  <span className={styles.tier}>Tier {tier}</span>
                </div>
                {next ? (
                  <>
                    <IconArrowRight size={22} className={styles.compareArrow} aria-hidden />
                    <div
                      className={`${styles.gearCard} ${styles.gearNext}`}
                      style={{ "--glow": glow } as CSSProperties}
                    >
                      <span className={styles.gearTag}>Next</span>
                      <Sprite grid={item(key, tier + 1)} scale={3} label={itemName(key, tier + 1)} />
                      <b className={styles.gearName}>{itemName(key, tier + 1)}</b>
                      <span className={styles.tier}>Tier {tier + 1}</span>
                    </div>
                  </>
                ) : key === "satchel" && (ownsHolding(state) || (state.ores.bagOfHolding ?? 0) > 0) ? (
                  <>
                    <IconArrowRight size={22} className={styles.compareArrow} aria-hidden />
                    <div
                      className={`${styles.gearCard} ${styles.gearNext}`}
                      style={{ "--glow": "#c8b8ff" } as CSSProperties}
                    >
                      <span className={styles.gearTag}>{ownsHolding(state) ? "Bound" : "Secret"}</span>
                      <Sprite grid={item(key, HOLDING_TIER)} scale={3} label={itemName(key, HOLDING_TIER)} />
                      <b className={styles.gearName}>{itemName(key, HOLDING_TIER)}</b>
                      <span className={styles.tier}>Tier {HOLDING_TIER}</span>
                    </div>
                  </>
                ) : (
                  <span className={styles.dim}>Masterwork. Nothing left to forge.</span>
                )}
              </div>
              {key === "satchel" && !next && !ownsHolding(state) && (state.ores.bagOfHolding ?? 0) > 0 && (
                <>
                  <span className={styles.dim}>
                    Sew the Wyrm's Bag of Holding into your Starmetal satchel. It carries twice as much, and keeps the
                    Starmetal set bonus.
                  </span>
                  <div className={styles.btnRow}>
                    <button
                      type="button"
                      className={`glass-btn-primary ${styles.actBtn}`}
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => craftGear(key),
                          () => "Bound: Bag of Holding",
                        )
                      }
                    >
                      Bind the Bag of Holding
                    </button>
                  </div>
                </>
              )}
              {key === "satchel" && ownsHolding(state) && (
                <span className={styles.dim}>The Bag of Holding is bound. Swap to it from the bottom bar.</span>
              )}
              {change && (
                <table className={styles.deltaTable}>
                  <tbody>
                    {change.rows.map((r) => (
                      <tr key={r.label} className={r.gain ? styles.deltaUp : ""}>
                        <th scope="row">{r.label}</th>
                        <td>{r.now}</td>
                        <td aria-hidden>→</td>
                        <td className={styles.deltaNext}>{r.next}</td>
                        <td className={styles.deltaGain}>{r.gain ?? "same"}</td>
                      </tr>
                    ))}
                    {change.perks.map((p) => (
                      <tr key={p.label} className={p.fresh ? styles.deltaPerk : ""}>
                        <th scope="row" colSpan={4}>
                          {p.label}
                        </th>
                        <td className={styles.deltaGain}>{p.fresh ? "NEW" : "kept"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {next && cost && (
                <>
                  <Cost cost={cost} ores={state.ores} config={config} />
                  {capped ? (
                    <div className={styles.dim}>
                      <IconLock size={12} /> Requires forge level {next.tier}.
                    </div>
                  ) : (
                    <div className={styles.btnRow}>
                      <button
                        type="button"
                        className={`glass-btn-primary ${styles.actBtn}`}
                        disabled={busy || !canAfford(cost, state.ores)}
                        onClick={() =>
                          void run(
                            () => craftGear(key),
                            () => `Forged: ${itemName(key, tier + 1)}`,
                          )
                        }
                      >
                        Forge {itemName(key, tier + 1)}
                      </button>
                      <PinButton id={`gear:${key}`} />
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
