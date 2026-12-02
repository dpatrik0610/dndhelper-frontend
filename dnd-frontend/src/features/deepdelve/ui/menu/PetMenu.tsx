import { NPCS } from "@features/deepdelve/art/npcs";
import { buyPet, followPet } from "@features/deepdelve/api/client";
import { companionIcon } from "@features/deepdelve/art/companionSprites";
import { PET_ART, petSprite } from "@features/deepdelve/art/pets";
import { canAfford } from "@features/deepdelve/domain/progression";
import { Cost } from "@features/deepdelve/ui/menu/Cost";
import { PinButton } from "@features/deepdelve/ui/menu/PinButton";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

export function PetMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useMenuAction(onState);
  const pets = config.pets.filter((p) => !p.mythic || state.foxRevealed || state.pets.includes(p.key));
  const current = config.pets.find((p) => p.key === state.pet);
  return (
    <>
      <div className={styles.marketHead}>
        <RasterPreview art={NPCS.pip} label={NPCS.pip.name} scale={3} />
        <p className={styles.quote}>
          "Mind your fingers near the little dragon." Pets fight alongside you. A pet can finish a monster when its tier
          is at least 3 above the depth.
        </p>
      </div>
      {current && (
        <button
          type="button"
          className={`glass-btn-secondary ${styles.actBtn}`}
          disabled={busy}
          onClick={() => void run(() => followPet(null))}
        >
          Leave {current.name} at camp
        </button>
      )}
      <div className={styles.pets}>
        {pets.map((p) => {
          const art = PET_ART[config.pets.indexOf(p)];
          const owned = state.pets.includes(p.key);
          const active = state.pet === p.key;
          return (
            <div
              key={p.key}
              className={`${styles.pet} ${p.mythic ? styles.mythic : ""} ${active ? styles.petActive : ""}`}
            >
              <MaterialSprite art={companionIcon(p.key) ?? petSprite(art)} scale={3} label={p.name} />
              <div className={styles.petBody}>
                <span className={styles.petMeta}>
                  {p.mythic ? "MYTHIC" : `TIER ${p.tier}`} ·{" "}
                  {p.tier > 3
                    ? `finishes foes alone on depths 1–${Math.min(10, p.tier - 3)}`
                    : "leaves the last blow to you"}
                </span>
                <b className={styles.pixel}>{p.name}</b>
                <span className={styles.dim}>{art.does}</span>
                {owned ? (
                  <button
                    type="button"
                    className={`${active ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.actBtn}`}
                    disabled={busy || active}
                    onClick={() => void run(() => followPet(p.key))}
                  >
                    {active ? "Following you" : "Take along"}
                  </button>
                ) : (
                  <>
                    <Cost cost={p.cost} ores={state.ores} config={config} />
                    <div className={styles.btnRow}>
                      <button
                        type="button"
                        className={`glass-btn-primary ${styles.actBtn}`}
                        disabled={busy || !canAfford(p.cost, state.ores)}
                        onClick={() =>
                          void run(
                            () => buyPet(p.key),
                            () => `${p.name} joins you`,
                          )
                        }
                      >
                        Adopt
                      </button>
                      <PinButton id={`pet:${p.key}`} />
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
