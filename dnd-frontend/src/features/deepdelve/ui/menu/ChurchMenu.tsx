import { churchBuy } from "@features/deepdelve/api/client";
import { gearIcon } from "@features/deepdelve/art/delver/gearAtlas";
import { BOMB_ICON, HOLY_TORCH_ICON } from "@features/deepdelve/art/effectSprites";
import { NPCS } from "@features/deepdelve/art/npcs";
import { shopIcon } from "@features/deepdelve/art/shopSprites";
import { bombSprite, greaterPotionSprite, recallScroll, reviveScroll } from "@features/deepdelve/art/supplies";
import { goalResources } from "@features/deepdelve/domain/goals";
import { canAfford } from "@features/deepdelve/domain/progression";
import { BLESSINGS, WARES } from "@features/deepdelve/domain/story";
import { HOLY_TORCH } from "@features/deepdelve/render/terrain";
import { EFFECT_ART } from "@features/deepdelve/art/status";
import { Coins } from "@features/deepdelve/ui/menu/Coins";
import { Cost } from "@features/deepdelve/ui/menu/Cost";
import { Purse } from "@features/deepdelve/ui/menu/Purse";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

const minutesLeft = (ms: number) =>
  ms >= 60_000 ? `${Math.floor(ms / 60_000)}m ${Math.floor((ms % 60_000) / 1000)}s` : `${Math.ceil(ms / 1000)}s`;

export function ChurchMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useMenuAction(onState);
  const prices = config.church ?? {};
  const maxMin = config.maxBlessingMinutes ?? 30;
  const holyTorchFrom = config.holyTorchFrom;
  const bombCap = state.bombCap ?? 3;
  const bombs = state.bombs ?? 0;
  const pouchCost =
    config.bombPouchOreCost && prices.bombPouch !== undefined
      ? { ...config.bombPouchOreCost, coins: prices.bombPouch }
      : null;
  const resources = goalResources(state);
  const supplies = [
    ...(holyTorchFrom !== undefined && state.deepestDepth >= holyTorchFrom && prices.holyTorch !== undefined
      ? [
          {
            key: "holyTorch",
            ...WARES.holyTorch,
            grid: HOLY_TORCH_ICON ?? HOLY_TORCH[1],
            have: `HOLY TORCHES · ${state.holyTorchStock ?? 0} / ${config.maxTorchStock}`,
            room: config.maxTorchStock - (state.holyTorchStock ?? 0),
          },
        ]
      : []),
    ...(prices.bomb !== undefined
      ? [
          {
            key: "bomb",
            ...WARES.bomb,
            grid: BOMB_ICON ?? bombSprite(),
            have: `BOMBS CARRIED · ${bombs} / ${bombCap}`,
            room: bombCap - bombs,
          },
        ]
      : []),
    {
      key: "greater",
      name: WARES.greater.name,
      blurb: WARES.greater.blurb,
      grid: shopIcon("greater") ?? greaterPotionSprite(),
      have: `ON YOUR BELT · ${state.potions + (state.greaterPotions ?? 0)} / ${state.belt}`,
      room: state.belt - state.potions - (state.greaterPotions ?? 0),
    },
    {
      key: "revive",
      name: WARES.revive.name,
      blurb: WARES.revive.blurb,
      grid: shopIcon("revive") ?? reviveScroll(),
      have: `IN YOUR SCROLL CASE · ${state.revives ?? 0} / ${config.maxRevives ?? 3}`,
      room: (config.maxRevives ?? 3) - (state.revives ?? 0),
    },
    {
      key: "recall",
      name: WARES.recall.name,
      blurb: WARES.recall.blurb,
      grid: shopIcon("recall") ?? recallScroll(),
      have: `IN YOUR SCROLL CASE · ${state.recalls ?? 0} / ${config.maxRecalls ?? 5}`,
      room: (config.maxRecalls ?? 5) - (state.recalls ?? 0),
    },
  ];
  return (
    <>
      <div className={styles.marketHead}>
        <RasterPreview art={NPCS.maren} label={NPCS.maren.name} scale={3} />
        <p className={styles.quote}>
          "I used to be a pirate. They held me in a cell on Gullrock, same place they held you. I had time to think in
          there. When I got out, I lit my first candle here. Now I light one for each of you at the lift bell."
        </p>
        <Purse coins={state.coins} />
      </div>
      <span className={styles.eyebrow}>Blessings</span>
      <span className={styles.dim}>
        Each runs on the real clock from the moment it's given, in the mine or out. Buy more to add time, up to {maxMin}{" "}
        minutes.
      </span>
      <div className={styles.pets}>
        {(Object.keys(BLESSINGS) as (keyof typeof BLESSINGS)[]).map((key) => {
          const b = BLESSINGS[key];
          const left = state.blessings?.[key] ?? 0;
          const offers = Object.entries(prices)
            .filter(([item]) => item.startsWith(`${key}-`))
            .map(([item, price]) => ({ item, price, minutes: Number(item.slice(key.length + 1)) }))
            .sort((a, b) => a.minutes - b.minutes);
          return (
            <div key={key} className={styles.pet}>
              <MaterialSprite art={shopIcon(key) ?? EFFECT_ART[key].grid} scale={4} label={b.name} />
              <div className={styles.petBody}>
                <b className={styles.pixel}>{b.name}</b>
                <span className={styles.dim}>{b.blurb}</span>
                <span className={styles.petMeta}>{left > 0 ? `ACTIVE · ${minutesLeft(left)} LEFT` : "NOT ACTIVE"}</span>
                <div className={styles.btnRow}>
                  {offers.map(({ item, price, minutes }, i) => {
                    const over = left + minutes * 60_000 > maxMin * 60_000;
                    return (
                      <button
                        key={item}
                        type="button"
                        className={`${i === 0 ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.actBtn}`}
                        disabled={busy || over || state.coins < price}
                        title={over ? `A blessing can't hold more than ${maxMin} minutes.` : undefined}
                        onClick={() =>
                          void run(
                            () => churchBuy(item),
                            () => `${b.name}: +${minutes} min`,
                          )
                        }
                      >
                        {minutes} min · {price.toLocaleString("en")}c
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <span className={styles.eyebrow}>Supplies</span>
      <div className={styles.pets}>
        {supplies.map((w) => {
          const price = prices[w.key] ?? 0;
          const counts = w.key === "holyTorch" || (w.key === "bomb" && state.bombPouch) ? [1, 10] : [1];
          return (
            <div key={w.key} className={styles.pet}>
              <MaterialSprite art={w.grid} scale={w.key === "holyTorch" ? 4 : 6} label={w.name} />
              <div className={styles.petBody}>
                <b className={styles.pixel}>{w.name}</b>
                <span className={styles.dim}>{w.blurb}</span>
                <span className={styles.petMeta}>{w.have}</span>
                <Coins n={price} have={state.coins} />
                <div className={styles.btnRow}>
                  {counts.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`${n === 1 ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.actBtn}`}
                      disabled={busy || w.room < n || state.coins < price * n}
                      onClick={() =>
                        void run(
                          () => churchBuy(w.key, n),
                          () => `Bought ${n} × ${w.name}`,
                        )
                      }
                    >
                      {n === 1 && w.room < 1 ? "Full" : `Buy ${n}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
        {pouchCost && (
          <div className={styles.pet}>
            <RasterPreview art={shopIcon("bomb-pouch") ?? gearIcon("satchel", 7)} scale={3} />
            <div className={styles.petBody}>
              <b className={styles.pixel}>Bomb Pouch</b>
              <span className={styles.dim}>Permanently raises your bomb capacity to {config.bombPouchCap}.</span>
              <span className={styles.dim}>"It's easier this way. :D"</span>
              {state.bombPouch ? (
                <span className={styles.petMeta}>UNLOCKED</span>
              ) : (
                <>
                  <Cost cost={pouchCost} ores={resources} config={config} />
                  <div className={styles.btnRow}>
                    <button
                      type="button"
                      className={`glass-btn-primary ${styles.actBtn}`}
                      disabled={busy || !canAfford(pouchCost, resources)}
                      onClick={() =>
                        void run(
                          () => churchBuy("bombPouch"),
                          () => "Bomb Pouch unlocked",
                        )
                      }
                    >
                      Unlock Bomb Pouch
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
