import { buyWare, sellOre } from "@features/deepdelve/api/client";
import { DIAMOND, MATERIALS } from "@features/deepdelve/art/materials";
import { TORCH_ICON } from "@features/deepdelve/art/effectSprites";
import { NPCS } from "@features/deepdelve/art/npcs";
import { shopIcon } from "@features/deepdelve/art/shopSprites";
import { potionSprite, scrollSprite } from "@features/deepdelve/art/supplies";
import { compact } from "@features/deepdelve/domain/progression";
import { resourceOf } from "@features/deepdelve/domain/resources";
import { WARES } from "@features/deepdelve/domain/story";
import { TORCH } from "@features/deepdelve/render/terrain";
import { Coins } from "@features/deepdelve/ui/menu/Coins";
import { Purse } from "@features/deepdelve/ui/menu/Purse";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { SELL_STEPS } from "@features/deepdelve/ui/menu/wares";
import { RasterPreview } from "@features/deepdelve/ui/RasterPreview";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

export function MarketMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useMenuAction(onState);
  const owned = [...config.ores, { key: DIAMOND, name: MATERIALS[DIAMOND].name }].filter(
    (o) => (state.ores[o.key] ?? 0) > 0,
  );
  const wares = [
    {
      key: "torch",
      name: "Torch",
      blurb: `Pitch and rag on a stick. Carry up to ${config.maxTorchStock} regular torches.`,
      grid: TORCH_ICON ?? TORCH[1],
      price: config.torchPrice,
      have: `REGULAR TORCHES · ${state.torchStock} / ${config.maxTorchStock}`,
      room: config.maxTorchStock - state.torchStock,
      counts: [1, 10],
    },
    {
      key: "potion",
      name: WARES.potion.name,
      blurb: WARES.potion.blurb,
      grid: shopIcon("potion") ?? potionSprite(),
      price: config.potionPrice,
      have: `ON YOUR BELT · ${state.potions + (state.greaterPotions ?? 0)} / ${state.belt}`,
      room: state.belt - state.potions - (state.greaterPotions ?? 0),
      counts: [1],
    },
    ...(state.firebolt
      ? []
      : [
          {
            key: "firebolt",
            name: WARES.firebolt.name,
            blurb: WARES.firebolt.blurb,
            grid: shopIcon("firebolt") ?? scrollSprite(),
            price: config.fireboltPrice,
            have: "ONE SCROLL, LEARNED FOR GOOD",
            room: 1,
            counts: [1],
          },
        ]),
  ];
  return (
    <>
      <div className={styles.marketHead}>
        <RasterPreview art={NPCS.hesk} label={NPCS.hesk.name} scale={3} />
        <p className={styles.quote}>
          "I'll weigh the copper here. If you've got starmetal in that bag, put it on the small scale."
        </p>
        <Purse coins={state.coins} />
      </div>
      <span className={styles.eyebrow}>Sell ore</span>
      {owned.length ? (
        <div className={styles.sellList}>
          {owned.map((o) => {
            const have = state.ores[o.key] ?? 0;
            const price = state.prices[o.key] ?? 0;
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
                      onClick={() => void run(() => sellOre(o.key, n), undefined, "buy")}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`glass-btn-primary ${styles.actBtn}`}
                    disabled={busy}
                    title={`Sell all for ${compact(have * price)} coins`}
                    onClick={() => void run(() => sellOre(o.key, have), undefined, "buy")}
                  >
                    All · {compact(have * price)}c
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <span className={styles.dim}>Nothing in your stores to sell. Bank some ore first.</span>
      )}
      <span className={styles.eyebrow}>Wares</span>
      <div className={styles.pets}>
        {wares.map((w) => (
          <div key={w.key} className={styles.pet}>
            <MaterialSprite art={w.grid} scale={w.key === "torch" ? 4 : 6} label={w.name} />
            <div className={styles.petBody}>
              <b className={styles.pixel}>{w.name}</b>
              <span className={styles.dim}>{w.blurb}</span>
              <span className={styles.petMeta}>{w.have}</span>
              <Coins n={w.price} have={state.coins} />
              <div className={styles.btnRow}>
                {w.counts.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`${n === 1 ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.actBtn}`}
                    disabled={busy || w.room < n || state.coins < w.price * n}
                    onClick={() =>
                      void run(
                        () => buyWare(w.key, n),
                        () => (w.key === "firebolt" ? "You learned Firebolt" : `Bought ${n} × ${w.name}`),
                      )
                    }
                  >
                    {w.room < 1 ? "Full" : w.key === "firebolt" ? "Learn it" : `Buy ${n}`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
