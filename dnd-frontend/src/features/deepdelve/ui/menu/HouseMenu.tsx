import { upgradeHouse } from "@features/deepdelve/api/client";
import { homeArt } from "@features/deepdelve/art/buildings/sprites";
import { HOUSE_LEVELS } from "@features/deepdelve/art/house";
import { compact } from "@features/deepdelve/domain/progression";
import { Purse } from "@features/deepdelve/ui/menu/Purse";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { IconArrowRight } from "@tabler/icons-react";

export function HouseMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useMenuAction(onState);
  const lv = Math.max(1, Math.min(HOUSE_LEVELS.length, state.houseLevel));
  const now = HOUSE_LEVELS[lv - 1];
  const next = HOUSE_LEVELS[lv];
  const cost = config.houses[lv]?.cost ?? 0;
  return (
    <>
      <div className={styles.marketHead}>
        <p className={styles.quote}>{now.blurb}</p>
        <Purse coins={state.coins} />
      </div>
      <div className={styles.compare}>
        <div className={styles.gearCard}>
          <span className={styles.gearTag}>Now</span>
          <RasterPreview art={homeArt(lv)} label={now.name} />
          <b className={styles.gearName}>{now.name}</b>
          <span className={styles.dim}>{now.perk}</span>
        </div>
        {next ? (
          <>
            <IconArrowRight size={22} className={styles.compareArrow} aria-hidden />
            <div className={`${styles.gearCard} ${styles.gearNext}`}>
              <span className={styles.gearTag}>Next</span>
              <RasterPreview art={homeArt(lv + 1)} label={next.name} />
              <b className={styles.gearName}>{next.name}</b>
              <span className={styles.dim}>{next.perk}</span>
            </div>
          </>
        ) : (
          <span className={styles.dim}>The grandest hall on Saltbell Isle. Nothing left to build.</span>
        )}
      </div>
      {next && (
        <>
          <div className={styles.barHead}>
            <span className={styles.eyebrow}>
              Home {lv} / {HOUSE_LEVELS.length}
            </span>
            <span className={styles.barText}>
              {compact(Math.min(state.coins, cost))} / {compact(cost)} coins
            </span>
          </div>
          <div className={styles.bar}>
            <div className={styles.satchelFill} style={{ width: `${Math.min(1, state.coins / cost) * 100}%` }} />
          </div>
          <button
            type="button"
            className={`glass-btn-primary ${styles.actBtn}`}
            disabled={busy || state.coins < cost}
            onClick={() => void run(upgradeHouse, () => `Moved into the ${next.name}`)}
          >
            Build the {next.name}
          </button>
        </>
      )}
    </>
  );
}
