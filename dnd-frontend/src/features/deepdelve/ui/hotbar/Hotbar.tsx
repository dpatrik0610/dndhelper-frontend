import type { MiningConfig, MiningState, SlotKey } from "@features/deepdelve/api/types";
import { companionIcon } from "@features/deepdelve/art/companionSprites";
import { gearIcon } from "@features/deepdelve/art/delver/gearAtlas";
import { BOMB_ICON, HOLY_TORCH_ICON, TORCH_ICON } from "@features/deepdelve/art/effectSprites";
import { PET_ART, petSprite } from "@features/deepdelve/art/pets";
import { tint } from "@features/deepdelve/art/pixel";
import { shopIcon } from "@features/deepdelve/art/shopSprites";
import {
  bombSprite,
  greaterPotionSprite,
  potionSprite,
  recallScroll,
  reviveScroll,
  scrollSprite,
} from "@features/deepdelve/art/supplies";
import { GEAR_SLOTS, type GearSlot, itemName, SETS } from "@features/deepdelve/domain/gear";
import {
  DASH_PERKS,
  forgedOf,
  HOLDING_TIER,
  ownsHolding,
  SET_BONUSES,
  setDoes,
  statLine,
  tiersOf,
  wearsHolding,
} from "@features/deepdelve/domain/progression";
import type { Drink, TorchKind } from "@features/deepdelve/engine/model";
import { HOLY_TORCH, TORCH } from "@features/deepdelve/render/terrain";
import { HotbarSlot } from "@features/deepdelve/ui/hotbar/HotbarSlot";
import { OptionPicker } from "@features/deepdelve/ui/hotbar/OptionPicker";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { type ReactNode, type RefObject, useState } from "react";

type HotbarPicker = GearSlot | "pet" | "potion" | "torch";

export function Hotbar({
  config,
  state,
  potions,
  greater,
  drink,
  onDrink,
  bombs,
  torchesLeft,
  holyTorchesLeft,
  torch,
  canSwitchTorch,
  onTorch,
  onPlaceTorch,
  inMine,
  boltRef,
  dragonFireballRef,
  starfallRef,
  top,
  onEquip,
  onPet,
  onRecall,
}: {
  config: MiningConfig;
  state: MiningState;
  potions: number;
  greater: number;
  drink: Drink;
  onDrink: (d: Drink) => void;
  bombs: number;
  torchesLeft: number;
  holyTorchesLeft: number;
  torch: TorchKind;
  canSwitchTorch: boolean;
  onTorch: (kind: TorchKind) => void;
  onPlaceTorch: () => void;
  inMine: boolean;
  boltRef: RefObject<HTMLDivElement | null>;
  dragonFireballRef: RefObject<HTMLDivElement | null>;
  starfallRef: RefObject<HTMLDivElement | null>;
  top?: ReactNode;
  onEquip: (slot: SlotKey, tier: number) => Promise<void>;
  onPet: (key: string | null) => Promise<void>;
  onRecall?: () => void;
}) {
  const tiers = tiersOf(state);
  const forged = forgedOf(state);
  const holding = wearsHolding(state);
  const set = state.stats.setBonus;
  const petIdx = state.pet ? config.pets.findIndex((p) => p.key === state.pet) : -1;
  const ownsDragon = state.pets.includes("dragon");
  const ownsFox = state.pets.includes("fox");
  const [picking, setPicking] = useState<HotbarPicker | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = inMine && picking !== "potion" && picking !== "torch" ? null : picking;
  const toggle = (p: HotbarPicker) => setPicking((cur) => (cur === p ? null : p));
  const choose = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      setPicking(null);
    } finally {
      setBusy(false);
    }
  };
  const swapTip = inMine ? "Swap gear at camp." : "Click to swap to another piece you've forged.";
  const ownedPets = config.pets.map((p, i) => ({ ...p, i })).filter((p) => state.pets.includes(p.key));
  const torchOptions = [
    { kind: "regular", name: "Torch", art: TORCH_ICON ?? TORCH[1], count: torchesLeft },
    { kind: "holy", name: "Holy Torch", art: HOLY_TORCH_ICON ?? HOLY_TORCH[1], count: holyTorchesLeft },
  ] as const;
  const selectedTorch = torch === "holy" ? torchOptions[1] : torchOptions[0];

  return (
    <div className={styles.hotbar}>
      {top}

      {pick === "torch" && canSwitchTorch && (
        <OptionPicker
          label="T places"
          options={torchOptions.map(({ kind, name, art, count }) => ({
            id: kind,
            name,
            art,
            count,
            title: `${name}, ${count} left`,
            empty: count <= 0,
          }))}
          selected={torch}
          keepFocus
          labelButtons
          onSelect={(kind) => {
            onTorch(kind);
            setPicking(null);
          }}
        >
          {inMine && (
            <button
              type="button"
              className={`glass-btn-secondary ${styles.hudBtn}`}
              disabled={selectedTorch.count <= 0}
              onClick={() => {
                onPlaceTorch();
                setPicking(null);
              }}
            >
              Place {selectedTorch.name}
            </button>
          )}
        </OptionPicker>
      )}
      {pick === "potion" && (
        <OptionPicker<Drink>
          label="Q drinks"
          options={(
            [
              ["potion", potionSprite(), "Healing draught", potions],
              ["greater", greaterPotionSprite(), "Greater Healing Potion", greater],
            ] as const
          ).map(([id, grid, name, count]) => ({
            id,
            art: shopIcon(id) ?? grid,
            name,
            count,
            title: `${name}, ${count} on your belt`,
            empty: count <= 0,
          }))}
          selected={drink}
          keepFocus
          onSelect={(kind) => {
            onDrink(kind);
            setPicking(null);
          }}
        />
      )}
      {pick && pick !== "pet" && pick !== "potion" && pick !== "torch" && (
        <OptionPicker
          label="Wear"
          options={[
            ...(config.slots.find((slot) => slot.key === pick)?.tiers ?? [])
              .slice(0, forged[pick] + 1)
              .map((tier) => tier.tier),
            ...(pick === "satchel" && ownsHolding(state) ? [HOLDING_TIER] : []),
          ].map((tier) => ({
            id: tier,
            art: gearIcon(pick, tier),
            name: itemName(pick, tier),
            title: `${itemName(pick, tier)}, tier ${tier}`,
            count: tier,
          }))}
          selected={pick === "satchel" && holding ? HOLDING_TIER : tiers[pick]}
          disabled={busy}
          onSelect={(tier) => void choose(() => onEquip(pick, tier))}
        />
      )}
      {pick === "pet" && (
        <OptionPicker
          label="Follow"
          options={[
            { id: null, art: tint(petSprite(PET_ART[0]), "#000000"), name: "No pet", empty: true },
            ...ownedPets.map(({ key, i, name }) => ({
              id: key,
              art: companionIcon(key) ?? petSprite(PET_ART[i]),
              name,
            })),
          ]}
          selected={petIdx < 0 ? null : state.pet}
          disabled={busy}
          onSelect={(key) => void choose(() => onPet(key))}
        />
      )}
      <div className={styles.hotRow}>
        <div className={styles.hotGroup}>
          {GEAR_SLOTS.map((slot) => {
            const info = config.slots.find((x) => x.key === slot);
            const t = tiers[slot];
            const bag = slot === "satchel" && holding;
            const shown = bag ? HOLDING_TIER : t;
            return (
              <HotbarSlot
                key={slot}
                art={gearIcon(slot, shown)}
                label={`${itemName(slot, shown)}, tier ${shown}`}
                className={set > 0 ? styles.hotSet : t >= 6 ? styles.hotGlow : ""}
                glow={t >= 6 ? (SETS[t].accent ?? SETS[t].base) : undefined}
                active={pick === slot}
                onClick={inMine ? undefined : () => toggle(slot)}
                tip={
                  <>
                    <b>{itemName(slot, shown)}</b> · tier {shown} / 10
                    {forged[slot] > t && ` (forged up to ${forged[slot]})`}
                    <br />
                    {info?.stat}
                    <br />
                    {bag
                      ? `Carries ${state.stats.capacity}, twice a Starmetal satchel.`
                      : info && statLine(slot, info.tiers[t].stats)}
                    <br />
                    {set > 0 ? (
                      <>
                        Set bonus <b>{SET_BONUSES[set][0]}</b>: {setDoes(set)} {DASH_PERKS[set]}
                      </>
                    ) : (
                      "Wear all six pieces of one metal, boots included, for a set bonus."
                    )}
                    <br />
                    {swapTip}
                  </>
                }
              />
            );
          })}
        </div>

        <div className={styles.hotGroup}>
          <HotbarSlot
            art={selectedTorch.art}
            hotkey="T"
            empty={selectedTorch.count <= 0}
            count={String(selectedTorch.count)}
            label={`${selectedTorch.name}, ${selectedTorch.count} left`}
            active={canSwitchTorch ? pick === "torch" : undefined}
            onClick={canSwitchTorch ? () => toggle("torch") : undefined}
            tip={
              <>
                <b>{selectedTorch.name}</b> · {selectedTorch.count} left
                <br />
                {inMine
                  ? torch === "holy"
                    ? "T plants one with twice the light range and healing rate of a regular torch. Undead in its light lose 8% of their maximum health per second."
                    : "T plants one above your head. Wounds mend in torchlight, and monsters never spawn near one."
                  : torch === "holy"
                    ? "Sister Maren sells holy torches at the chapel."
                    : `Hesk sells regular torches at camp for ${config.torchPrice} coins each.`}
                {canSwitchTorch && " Click to switch torch types."}
              </>
            }
          />
          <HotbarSlot
            art={shopIcon(state.fireball ? "fireball" : "firebolt") ?? scrollSprite(!!state.fireball)}
            hotkey="F"
            empty={!state.firebolt}
            label={state.fireball ? "Fireball" : state.firebolt ? "Firebolt" : "Firebolt, not learned"}
            tip={
              state.fireball ? (
                <>
                  <b>Fireball</b> · F or right-click to throw it at the cursor. 5× your Hit, burning every monster
                  within 2 tiles of where it lands.
                </>
              ) : state.firebolt ? (
                <>
                  <b>Firebolt</b> · F or right-click to throw it at the cursor. The only thing that hurts a mimic.
                </>
              ) : (
                <>
                  <b>Firebolt</b> · not learned yet. Moss the peddler teaches it down in the mine.
                </>
              )
            }
          >
            {state.firebolt && <div ref={boltRef} className={styles.hotCooldown} />}
          </HotbarSlot>
          <HotbarSlot
            art={shopIcon(drink) ?? (drink === "greater" ? greaterPotionSprite() : potionSprite())}
            hotkey="Q"
            empty={(drink === "greater" ? greater : potions) <= 0}
            count={
              (drink === "greater" ? greater : potions) > 0 ? `×${drink === "greater" ? greater : potions}` : undefined
            }
            label={drink === "greater" ? `Greater Healing Potions, ${greater}` : `Healing draughts, ${potions}`}
            active={pick === "potion"}
            onClick={() => toggle("potion")}
            tip={
              <>
                {drink === "greater" ? (
                  <>
                    <b>Greater Healing Potion</b> × {greater} · Q heals you completely.
                  </>
                ) : (
                  <>
                    <b>Healing draught</b> × {potions} · Q heals 60% of your health.
                  </>
                )}
                <br />
                Click to pick which potion Q drinks. If that one runs out, Q drinks the other.
                {potions + greater <= 0 && " Hesk and Moss sell draughts; Sister Maren sells the greater kind."}
              </>
            }
          />
        </div>

        <div className={styles.hotGroup}>
          <HotbarSlot
            art={BOMB_ICON ?? bombSprite()}
            hotkey="B"
            empty={bombs <= 0}
            count={bombs > 0 ? `×${bombs}` : undefined}
            label={`Bombs, ${bombs} of ${state.bombCap ?? 3}`}
            tip={
              <>
                <b>Blasting Bomb</b> × {bombs} / {state.bombCap ?? 3} · B readies one, B again lights it at the cursor.
                It levels everything within 7 tiles and hits you for 200 (less armor) if you're inside the ring.
                {bombs <= 0 && " Sister Maren and Moss sell them."}
              </>
            }
          />
          <HotbarSlot
            art={shopIcon("recall") ?? recallScroll()}
            hotkey="R"
            empty={!state.recalls}
            count={state.recalls ? `×${state.recalls}` : undefined}
            label={`Scrolls of the Tide, ${state.recalls ?? 0}`}
            onClick={inMine && state.recalls ? onRecall : undefined}
            tip={
              <>
                <b>Scroll of the Tide</b> × {state.recalls ?? 0} ·{" "}
                {inMine
                  ? "R reads one and carries you home to camp at once, with everything you carry."
                  : "Read one in the mine to get home instantly. Sister Maren sells them at the chapel."}
              </>
            }
          />
          <HotbarSlot
            art={shopIcon("revive") ?? reviveScroll()}
            empty={!state.revives}
            count={state.revives ? `×${state.revives}` : undefined}
            label={`Scrolls of Second Breath, ${state.revives ?? 0}`}
            tip={
              <>
                <b>Scroll of Second Breath</b> × {state.revives ?? 0} · If you fall in the mine, you'll be offered one
                before you faint: back up at full health, satchel and all.
                {!state.revives && " Sister Maren sells them at the chapel."}
              </>
            }
          />
        </div>

        <div className={styles.hotGroup}>
          <HotbarSlot
            art={
              (petIdx >= 0 ? companionIcon(config.pets[petIdx].key) : undefined) ??
              petSprite(PET_ART[Math.max(0, petIdx)])
            }
            empty={petIdx < 0}
            label={petIdx >= 0 ? config.pets[petIdx].name : "No pet"}
            hotkey={ownsDragon || ownsFox ? "X" : undefined}
            active={pick === "pet"}
            onClick={inMine || !state.pets.length ? undefined : () => toggle("pet")}
            tip={
              <>
                {petIdx >= 0 ? (
                  <>
                    <b>{config.pets[petIdx].name}</b> · {PET_ART[petIdx].does}
                    {state.pet === "dragon" && (
                      <>
                        <br />
                        <b>Dragon Fireball · X</b> · Fires toward the cursor, or straight ahead if the cursor is off the
                        mine. Deals huge damage and clears stone and ore in a 7-tile radius. Recharges in 1 minute while
                        the Baby Dragon follows you.
                      </>
                    )}
                    {state.pet === "fox" && (
                      <>
                        <br />
                        <b>Starfall · X</b> · Calls down a meteor that clears stone and ore and instantly kills monsters
                        in a 15-tile radius. Recharges in 90 seconds.
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <b>No pet following</b> · Pip sells them at camp.
                    {(ownsDragon || ownsFox) && (
                      <>
                        <br />
                        <b>Pet Ability · X</b> · Follow the Baby Dragon or Starfell Fox to use its ability.
                      </>
                    )}
                  </>
                )}
                {state.pets.length > 0 && (
                  <>
                    <br />
                    {inMine ? "Swap pets at camp." : "Click to pick who follows you."}
                  </>
                )}
              </>
            }
          >
            {state.pet === "fox" && ownsFox ? (
              <div ref={starfallRef} className={styles.hotCooldown} />
            ) : (
              ownsDragon && <div ref={dragonFireballRef} className={styles.hotCooldown} />
            )}
          </HotbarSlot>
        </div>
      </div>
    </div>
  );
}
