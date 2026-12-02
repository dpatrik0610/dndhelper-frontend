import type { MiningConfig, MiningState, SlotKey } from "@features/deepdelve/api/types";
import { companionIcon } from "@features/deepdelve/art/companionSprites";
import { BOMB_ICON, HOLY_TORCH_ICON, TORCH_ICON } from "@features/deepdelve/art/effectSprites";
import { useGearArt } from "@features/deepdelve/ui/gear/useGearArt";
import { itemName } from "@features/deepdelve/domain/gear";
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
import { GEAR_SLOTS, type GearSlot, SETS } from "@features/deepdelve/domain/gear";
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
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { type ReactNode, type RefObject, useState } from "react";

import { HotbarSlot } from "./HotbarSlot";
import { OptionPicker } from "./OptionPicker";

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
  top?: ReactNode;
  onEquip: (slot: SlotKey, tier: number) => Promise<void>;
  onPet: (key: string | null) => Promise<void>;
  onRecall?: () => void;
}) {
  const item = useGearArt();
  const tiers = tiersOf(state);
  const forged = forgedOf(state);
  const holding = wearsHolding(state);
  const set = state.stats.setBonus;
  const petIdx = state.pet ? config.pets.findIndex((p) => p.key === state.pet) : -1;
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
    { kind: "regular", name: "Torch", grid: TORCH[1], art: TORCH_ICON, count: torchesLeft },
    { kind: "holy", name: "Holy Torch", grid: HOLY_TORCH[1], art: HOLY_TORCH_ICON, count: holyTorchesLeft },
  ] as const;
  const selectedTorch = torch === "holy" ? torchOptions[1] : torchOptions[0];

  return (
    <div className={styles.hotbar}>
      {top}

      {pick === "torch" && canSwitchTorch && (
        <OptionPicker
          label="T places"
          options={torchOptions.map(({ kind, name, grid, art, count }) => ({
            id: kind,
            name,
            grid,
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
            grid,
            art: shopIcon(id),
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
            grid: item(pick, tier),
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
            { id: null, grid: tint(petSprite(PET_ART[0]), "#000000"), name: "No pet", empty: true },
            ...ownedPets.map(({ key, i, name }) => ({ id: key, grid: petSprite(PET_ART[i]), art: companionIcon(key), name })),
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
                grid={item(slot, shown)}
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
            grid={selectedTorch.grid}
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
            grid={scrollSprite(!!state.fireball)}
            art={shopIcon(state.fireball ? "fireball" : "firebolt")}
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
            grid={drink === "greater" ? greaterPotionSprite() : potionSprite()}
            art={shopIcon(drink)}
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
            grid={bombSprite()}
            art={BOMB_ICON}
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
            grid={recallScroll()}
            art={shopIcon("recall")}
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
            grid={reviveScroll()}
            art={shopIcon("revive")}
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
            grid={petSprite(PET_ART[Math.max(0, petIdx)])}
            art={petIdx >= 0 ? companionIcon(config.pets[petIdx].key) : undefined}
            empty={petIdx < 0}
            label={petIdx >= 0 ? config.pets[petIdx].name : "No pet"}
            active={pick === "pet"}
            onClick={inMine || !state.pets.length ? undefined : () => toggle("pet")}
            tip={
              <>
                {petIdx >= 0 ? (
                  <>
                    <b>{config.pets[petIdx].name}</b> · {PET_ART[petIdx].does}
                  </>
                ) : (
                  <>
                    <b>No pet following</b> · Pip sells them at camp.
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
          />
        </div>
      </div>
    </div>
  );
}
