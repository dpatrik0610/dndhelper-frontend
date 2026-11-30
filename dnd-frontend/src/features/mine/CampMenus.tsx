import { type CSSProperties, useState } from "react";
import { Tooltip } from "@mantine/core";
import { FallScreen } from "@features/mine/FallScreen";
import { IconArrowRight, IconLock, IconPin, IconPinFilled, IconX } from "@tabler/icons-react";
import { pushNote } from "./notes";
import {
  buyPet,
  buyWare,
  churchBuy,
  craftGear,
  descend,
  followPet,
  type ForgeInfo,
  type MiningConfig,
  type MiningState,
  type MiningTier,
  type OreCounts,
  sellOre,
  type SlotKey,
  smeltAlloy,
  upgradeForge,
  upgradeHouse,
} from "@services/miningService";
import { forgeSprite } from "./art/forge";
import { HOUSE_LEVELS, houseIcon } from "./art/house";
import type { Grid } from "./art/pixel";
import { alloyIcon, COIN, DIAMOND, MAGMA_CORE, MATERIALS } from "./art/materials";
import { merchantSprite, priestSprite, smithSprite, wickSprite } from "./art/npcs";
import { GEAR_SLOTS, item, itemName, SETS } from "./art/gear";
import { PET_ART, petSprite } from "./art/pets";
import {
  bombSprite,
  chartSprite,
  ENEMIES,
  greaterPotionSprite,
  oilSprite,
  potionSprite,
  recallScroll,
  reviveScroll,
  scrollSprite,
} from "./art/world";
import { forgeUpgradeCost, type Goal, goalResources, goalsFor, pickGoal, progress, setPinnedGoal, usePinnedGoal } from "./goals";
import { canAfford, compact, discounted, forgedOf, HOLDING_TIER, ownsHolding, statRows } from "./mine";
import { HOLY_TORCH, oreIcon, TORCH } from "./render";
import { play, type Sfx } from "./sound";
import { EFFECT_ART } from "./Effects";
import { Sprite } from "./Sprite";
import { BLESSINGS, FOREMAN, MOSS_LINES, PAGES, WARES, wickLines } from "./story";
import { resourceOf } from "./resources";
import styles from "./Mine.module.css";

type MenuProps = { config: MiningConfig; state: MiningState; onState: (s: MiningState) => void };

function nextGearCost(config: MiningConfig, forge: ForgeInfo, next?: MiningTier) {
  if (!next?.cost) return null;
  const required = next.tier <= forge.maxTier ? forge : config.forges.find((f) => next.tier <= f.maxTier);
  return discounted(next.cost, required?.discount ?? forge.discount);
}

function Cost({ cost, ores, config }: { cost: OreCounts; ores: OreCounts; config: MiningConfig }) {
  return (
    <div className={styles.costs}>
      {Object.entries(cost).map(([key, need]) => {
        const r = resourceOf(config, key);
        const have = ores[key] ?? 0;
        const format = key === "coins" ? (n: number) => n.toLocaleString("en") : compact;
        return (
          <span
            key={key}
            className={`${styles.cost} ${have >= need ? styles.costOk : ""} ${r.special ? styles.costSpecial : ""}`}
          >
            <Sprite grid={r.grid} scale={1} />
            {format(Math.min(have, need))} / {format(need)} {r.name}
          </span>
        );
      })}
    </div>
  );
}

function PinButton({ id }: { id: string }) {
  const pinned = usePinnedGoal();
  const on = pinned === id;
  return (
    <button
      type="button"
      className={`${on ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.actBtn}`}
      aria-pressed={on}
      onClick={() => setPinnedGoal(on ? null : id)}
    >
      {on ? <IconPinFilled size={14} /> : <IconPin size={14} />} {on ? "Tracking" : "Track"}
    </button>
  );
}

const WARE_ART: Record<string, () => Grid> = {
  firebolt: () => scrollSprite(),
  fireball: () => scrollSprite(true),
  potion: potionSprite,
  bomb: bombSprite,
  torch: () => TORCH[1],
  chart: chartSprite,
  oil: oilSprite,
  [MAGMA_CORE]: () => MATERIALS[MAGMA_CORE].grid,
};
const MOSS_ONLY = new Set(["chart", "oil", MAGMA_CORE]);
const SPELLS = new Set(["firebolt", "fireball"]);

const GOAL_PLACE: Record<Goal["kind"], string> = { gear: "Thora's smithy", forge: "the forge", pet: "Pip's stall" };

export function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className={styles.barHead}>
      <span className={styles.eyebrow}>{title}</span>
      <button
        type="button"
        className={`glass-btn-secondary ${styles.closeBtn}`}
        aria-label={`Close ${title}`}
        onClick={onClose}
      >
        <IconX size={14} />
      </button>
    </div>
  );
}

export function NextGoal({
  config,
  state,
  satchel,
  onClose,
}: {
  config: MiningConfig;
  state: MiningState;
  satchel: OreCounts;
  onClose: () => void;
}) {
  const pinned = usePinnedGoal();
  const resources = goalResources(state, satchel);
  const goal = pickGoal(goalsFor(config, state), resources, pinned);
  if (!goal) return null;
  const ready = canAfford(goal.cost, resources);
  const banked = canAfford(goal.cost, goalResources(state));
  return (
    <div className={`${styles.block} ${styles.hudPanel} ${styles.goalCard}`}>
      <PanelHead title={goal.id === pinned ? "Tracking" : "Next goal"} onClose={onClose} />
      <div className={styles.barHead}>
        <b className={styles.pixel}>{goal.name}</b>
        <span className={styles.barText}>{Math.floor(progress(goal.cost, resources) * 100)}%</span>
      </div>
      <div className={styles.bar}>
        <div
          className={`${styles.satchelFill} ${ready ? styles.goalReady : ""}`}
          style={{ width: `${progress(goal.cost, resources) * 100}%` }}
        />
      </div>
      <Cost cost={goal.cost} ores={resources} config={config} />
      {ready && (
        <span className={styles.goalNote}>
          {banked ? `Ready! Visit ${GOAL_PLACE[goal.kind]}.` : `Ready! Bank your satchel, then visit ${GOAL_PLACE[goal.kind]}.`}
        </span>
      )}
      {goal.id === pinned && (
        <button type="button" className={`glass-btn-secondary ${styles.actBtn}`} onClick={() => setPinnedGoal(null)}>
          Stop tracking
        </button>
      )}
    </div>
  );
}

export interface TripReport {
  fainted: boolean;
  haul: OreCounts;
  fresh: string[];
  ready: Goal[];
}

const GOAL_ACTIONS: Record<Goal["kind"], [string, (name: string) => string, (key: string) => Promise<MiningState>]> = {
  gear: ["Forge it", (name) => `Forge the ${name}?`, (key) => craftGear(key as SlotKey)],
  forge: ["Rebuild", (name) => `Rebuild into the ${name}?`, () => upgradeForge()],
  pet: ["Adopt", (name) => `Adopt the ${name}?`, (key) => buyPet(key)],
};

export function TripSummary({ config, state, onState, report, onClose }: MenuProps & { report: TripReport; onClose: () => void }) {
  const { busy, run } = useRun(onState);
  const [confirming, setConfirming] = useState<string | null>(null);
  const live = new Map(goalsFor(config, state).map((g) => [g.id, g]));
  const ready = report.ready.filter((g) => live.get(g.id)?.name === g.name);
  const resources = goalResources(state);
  const haul = Object.entries(report.haul).filter(([, n]) => n > 0);
  const HaulHeading = report.fainted ? "h3" : "h2";
  const summary = (
    <>
      <div className={styles.summary}>
        {!report.fainted && <span className={styles.eyebrow}>Back at camp</span>}
        <HaulHeading className={styles.h2}>
          {haul.length ? `Banked ${compact(haul.reduce((a, [, n]) => a + n, 0))} ore` : "Empty-handed, but alive"}
        </HaulHeading>
        {report.fainted && <span className={styles.dim}>You woke up at camp with half your haul.</span>}
        {haul.length > 0 && (
          <div className={styles.satchelList}>
            {haul.map(([key, n]) => {
              const r = resourceOf(config, key);
              const fresh = report.fresh.includes(key);
              return (
                <span key={key} className={`${styles.satchelItem} ${fresh ? styles.freshOre : ""}`} title={r.name}>
                  <Sprite grid={r.grid} scale={2} />
                  {compact(n)} {r.name}
                  {fresh && " · NEW"}
                </span>
              );
            })}
          </div>
        )}
        {ready.length > 0 && (
          <>
            <span className={styles.eyebrow}>Suggestions</span>
            <span className={styles.dim}>
              Just ideas for what your stores can pay for now. Nothing is bought until you confirm, and you can always spend your ore at the
              smithy, the forge or the pet shop instead.
            </span>
            {ready.map((g) => {
              const [label, ask, act] = GOAL_ACTIONS[g.kind];
              const affordable = canAfford(g.cost, resources);
              if (confirming === g.id && affordable)
                return (
                  <div key={g.id} className={`${styles.readyRow} ${styles.readyConfirm}`}>
                    <div className={styles.readyAsk}>
                      <span className={styles.pixel}>{ask(g.name)}</span>
                      <Cost cost={g.cost} ores={resources} config={config} />
                    </div>
                    <div className={styles.btnRow}>
                      <button type="button" className={`glass-btn-secondary ${styles.actBtn}`} onClick={() => setConfirming(null)}>
                        Cancel
                      </button>
                      <button
                        type="button"
                        className={`glass-btn-primary ${styles.actBtn}`}
                        disabled={busy}
                        onClick={() => {
                          setConfirming(null);
                          void run(() => act(g.key), () => `${g.name} is yours`);
                        }}
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                );
              return (
                <div key={g.id} className={styles.readyRow}>
                  <span className={styles.pixel}>{g.name}</span>
                  <button
                    type="button"
                    className={`glass-btn-secondary ${styles.actBtn}`}
                    disabled={busy || !affordable}
                    onClick={() => setConfirming(g.id)}
                  >
                    {label}…
                  </button>
                </div>
              );
            })}
          </>
        )}
      </div>
      <button type="button" className={`glass-btn-secondary ${styles.actBtn}`} onClick={onClose}>
        Back to camp (Esc)
      </button>
    </>
  );
  return report.fainted ? (
    <FallScreen>{summary}</FallScreen>
  ) : (
    <section className={styles.found} aria-label="Trip summary">
      {summary}
    </section>
  );
}

function useRun(onState: (s: MiningState) => void) {
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<MiningState>, done?: (s: MiningState) => string, sfx?: Sfx) => {
    setBusy(true);
    try {
      const s = await action();
      const cue = sfx ?? (done ? "buy" : null);
      if (cue) play(cue);
      onState(s);
      if (done) pushNote({ text: done(s), color: "#ffd77a" });
    } catch (e) {
      pushNote({ title: "Not now", text: (e as Error).message, color: "#ff8a6a" });
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

function Wick({ state }: { state: MiningState }) {
  const [line] = useState(() => {
    const lines = wickLines(state);
    return lines[Math.floor(Math.random() * lines.length)];
  });
  const [page, setPage] = useState<number | null>(null);
  const found = new Set(state.pages);
  return (
    <div className={styles.wick}>
      <Sprite grid={wickSprite()} scale={2} label="Old Wick" />
      <div className={styles.wickBody}>
        <p className={styles.wickLine}>
          <b className={styles.pixel}>Old Wick:</b> "{line}"
        </p>
        <div className={styles.ledgerRow}>
          <span className={styles.petMeta}>
            The foreman's ledger · {found.size} / {PAGES.length}
          </span>
          {PAGES.map((_, i) => {
            const n = i + 1;
            const has = found.has(n);
            return (
              <Tooltip key={n} label={has ? `Page ${n}` : `Lost somewhere in depth ${n}`} withArrow>
                <button
                  type="button"
                  className={`${styles.pageBtn} ${page === n ? styles.pageOpen : ""}`}
                  disabled={!has}
                  aria-label={has ? `Read page ${n}` : `Page ${n}, not found yet`}
                  onClick={() => setPage(page === n ? null : n)}
                >
                  {has ? n : "?"}
                </button>
              </Tooltip>
            );
          })}
        </div>
        {page && <LedgerPage n={page} />}
      </div>
    </div>
  );
}

export function LedgerPage({ n }: { n: number }) {
  return (
    <blockquote className={styles.ledgerPage}>
      <span className={styles.petMeta}>
        {FOREMAN} · page {n}
      </span>
      <p>{PAGES[n - 1]}</p>
    </blockquote>
  );
}

export function LiftMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useRun(onState);
  return (
    <>
      <Wick state={state} />
      <div className={styles.depths}>
        {config.depths.map((d) => {
          const locked = d.number > state.deepestDepth;
          const foe = ENEMIES[d.number - 1];
          return (
            <button
              key={d.number}
              type="button"
              className={`${styles.depthCard} ${locked ? styles.locked : ""}`}
              disabled={locked || busy}
              onClick={() => void run(() => descend(d.number), undefined, "lift")}
            >
              <span className={styles.depthNum}>{locked ? <IconLock size={14} /> : d.number}</span>
              <span className={styles.depthInfo}>
                <b>{d.name}</b>
                <span>
                  {locked
                    ? `Break the seal at depth ${d.number - 1} with a ${itemName("pickaxe", d.number - 1)}`
                    : `${foe.name} · ${config.ores[2 * d.number - 2].name}, ${config.ores[2 * d.number - 1].name}`}
                </span>
              </span>
              <span className={styles.depthOres}>
                <Sprite grid={oreIcon(2 * d.number - 2)} scale={1} />
                <Sprite grid={oreIcon(2 * d.number - 1)} scale={1} />
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function ForgeCard({ forge, upgrade = false, alloy }: { forge: ForgeInfo; upgrade?: boolean; alloy?: string }) {
  return (
    <div className={`${styles.gearCard} ${upgrade ? styles.gearNext : ""}`}>
      <span className={styles.gearTag}>{upgrade ? "Upgrade" : "Now"}</span>
      <Sprite grid={forgeSprite(forge.level)} scale={2} />
      <b className={styles.gearName}>{forge.name}</b>
      <span className={styles.tier}>Level {forge.level}</span>
      <span className={styles.dim}>Gear up to tier {forge.maxTier}</span>
      {forge.discount > 0 && <span className={styles.dim}>{Math.round(forge.discount * 100)}% off gear recipes</span>}
      {alloy && <span className={styles.dim}>Unlocks {alloy} smelting</span>}
    </div>
  );
}

export function ForgeMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useRun(onState);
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
        From tier 4, every gear recipe uses bars from its own tier alongside raw ore. Many higher tiers also use an earlier alloy.
        Keep some ore from the shallow levels for smelting.
      </span>
      <div className={styles.slots}>
        {(config.alloys ?? []).map((a) => {
          const have = state.ores[a.key] ?? 0;
          const most = Math.min(1000, ...Object.entries(a.recipe).map(([k, n]) => Math.floor((state.ores[k] ?? 0) / n)));
          const need = wanted(a.key);
          const short = Math.max(0, need - have);
          const locked = a.tier > forge.maxTier;
          const smelt = (n: number) => void run(() => smeltAlloy(a.key, n), () => `Smelted ${compact(n)} ${a.name}`);
          return (
            <div key={a.key} className={styles.slot}>
              <span className={styles.eyebrow}>Tier {a.tier}</span>
              <div className={styles.forgeHead}>
                <span className={styles.alloyGlow} style={{ "--glow": a.color } as CSSProperties}>
                  <Sprite grid={alloyIcon(a.tier, a.color)} scale={3} label={a.name} />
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

export function SmithMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useRun(onState);
  const tiers = forgedOf(state);
  const forge = config.forges[state.forgeLevel - 1];
  return (
    <>
      <div className={styles.forgeHead}>
        <Sprite grid={smithSprite()} scale={2} label="Thora Anvilsong" />
        <div className={styles.forgeInfo}>
          <b className={styles.pixel}>Thora Anvilsong</b>
          <span className={styles.dim}>
            "Bring me the ore on the list. From tier 4 I'll need bars as well. If the forge can't get hot enough, we'll have to rebuild it first."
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
                    <div className={`${styles.gearCard} ${styles.gearNext}`} style={{ "--glow": "#c8b8ff" } as CSSProperties}>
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
                      onClick={() => void run(() => craftGear(key), () => "Bound: Bag of Holding")}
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

export function PetMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useRun(onState);
  const pets = config.pets.filter((p) => !p.mythic || state.foxRevealed || state.pets.includes(p.key));
  const current = config.pets.find((p) => p.key === state.pet);
  return (
    <>
      <p className={styles.quote}>
        "Mind your fingers near the little dragon." Pets fight alongside you. A pet can finish a monster when its tier is at
        least 3 above the depth.
      </p>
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
              <Sprite grid={petSprite(art)} scale={3} label={p.name} />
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

export function OrePouch({ config, state }: { config: MiningConfig; state: MiningState }) {
  return (
    <div className={styles.pouch}>
      {config.ores.map((o, i) => {
        const known = !!state.mined[o.key];
        return (
          <Tooltip
            key={o.key}
            multiline
            w={240}
            withArrow
            label={
              known
                ? `${o.lore} Mined so far: ${compact(state.mined[o.key])}.`
                : `Unknown ore, found from depth ${Math.floor(i / 2) + 1}.`
            }
          >
            <div className={`${styles.oreCell} ${known ? "" : styles.oreUnknown}`}>
              <Sprite grid={oreIcon(i)} scale={1} />
              <span className={styles.oreName}>{known ? o.name : "???"}</span>
              <span className={styles.oreCount}>{compact(state.ores[o.key] ?? 0)}</span>
            </div>
          </Tooltip>
        );
      })}
      {(config.alloys ?? []).map((a) =>
        state.ores[a.key] ? (
          <Tooltip key={a.key} multiline w={240} withArrow label={`${a.lore} Smelted at the forge for tier ${a.tier} gear.`}>
            <div className={`${styles.oreCell} ${styles.oreSpecial}`}>
              <Sprite grid={alloyIcon(a.tier, a.color)} scale={1} />
              <span className={styles.oreName}>{a.name}</span>
              <span className={styles.oreCount}>{compact(state.ores[a.key] ?? 0)}</span>
            </div>
          </Tooltip>
        ) : null,
      )}
      {Object.entries(MATERIALS).map(([key, m]) =>
        state.ores[key] ? (
          <Tooltip key={key} multiline w={240} withArrow label={m.lore}>
            <div className={`${styles.oreCell} ${styles.oreSpecial}`}>
              <Sprite grid={m.grid} scale={1} />
              <span className={styles.oreName}>{m.name}</span>
              <span className={styles.oreCount}>{compact(state.ores[key] ?? 0)}</span>
            </div>
          </Tooltip>
        ) : null,
      )}
    </div>
  );
}

function Coins({ n, have }: { n: number; have?: number }) {
  return (
    <span className={`${styles.cost} ${have === undefined || have >= n ? styles.costOk : ""}`}>
      <Sprite grid={COIN} scale={1} />
      {compact(n)} coins
    </span>
  );
}

export function Purse({ coins }: { coins: number }) {
  return (
    <span className={styles.purse}>
      <Sprite grid={COIN} scale={2} label="Coin pouch" />
      <b className={styles.pixel}>{coins.toLocaleString("en")}</b>
      <span className={styles.dim}>coins</span>
    </span>
  );
}

const SELL_STEPS = [1, 10, 100];

export function MarketMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useRun(onState);
  const owned = [...config.ores, { key: DIAMOND, name: MATERIALS[DIAMOND].name }].filter((o) => (state.ores[o.key] ?? 0) > 0);
  const wares = [
    {
      key: "torch",
      name: "Torch",
      blurb: `Pitch and rag on a stick. Carry up to ${config.maxTorchStock} regular torches.`,
      grid: TORCH[1],
      price: config.torchPrice,
      have: `REGULAR TORCHES · ${state.torchStock} / ${config.maxTorchStock}`,
      room: config.maxTorchStock - state.torchStock,
      counts: [1, 10],
    },
    {
      key: "potion",
      name: WARES.potion.name,
      blurb: WARES.potion.blurb,
      grid: potionSprite(),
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
            grid: scrollSprite(),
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
        <Sprite grid={merchantSprite()} scale={2} label="Hesk Saltpenny" />
        <p className={styles.quote}>"I'll weigh the copper here. If you've got starmetal in that bag, put it on the small scale."</p>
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
                <Sprite grid={resourceOf(config, o.key).grid} scale={1} />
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
            <Sprite grid={w.grid} scale={w.key === "torch" ? 4 : 6} label={w.name} />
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

export function HouseMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useRun(onState);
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
          <Sprite grid={houseIcon(lv)} scale={2} label={now.name} />
          <b className={styles.gearName}>{now.name}</b>
          <span className={styles.dim}>{now.perk}</span>
        </div>
        {next ? (
          <>
            <IconArrowRight size={22} className={styles.compareArrow} aria-hidden />
            <div className={`${styles.gearCard} ${styles.gearNext}`}>
              <span className={styles.gearTag}>Next</span>
              <Sprite grid={houseIcon(lv + 1)} scale={2} label={next.name} />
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

const minutesLeft = (ms: number) => (ms >= 60_000 ? `${Math.floor(ms / 60_000)}m ${Math.floor((ms % 60_000) / 1000)}s` : `${Math.ceil(ms / 1000)}s`);

export function ChurchMenu({ config, state, onState }: MenuProps) {
  const { busy, run } = useRun(onState);
  const prices = config.church ?? {};
  const maxMin = config.maxBlessingMinutes ?? 30;
  const holyTorchFrom = config.holyTorchFrom;
  const bombCap = state.bombCap ?? 3;
  const bombs = state.bombs ?? 0;
  const pouchCost = config.bombPouchOreCost && prices.bombPouch !== undefined
    ? { ...config.bombPouchOreCost, coins: prices.bombPouch }
    : null;
  const resources = goalResources(state);
  const supplies = [
    ...(holyTorchFrom !== undefined && state.deepestDepth >= holyTorchFrom && prices.holyTorch !== undefined ? [{
      key: "holyTorch",
      ...WARES.holyTorch,
      grid: HOLY_TORCH[1],
      have: `HOLY TORCHES · ${state.holyTorchStock ?? 0} / ${config.maxTorchStock}`,
      room: config.maxTorchStock - (state.holyTorchStock ?? 0),
    }] : []),
    ...(prices.bomb !== undefined ? [{
      key: "bomb",
      ...WARES.bomb,
      grid: bombSprite(),
      have: `BOMBS CARRIED · ${bombs} / ${bombCap}`,
      room: bombCap - bombs,
    }] : []),
    {
      key: "greater",
      name: WARES.greater.name,
      blurb: WARES.greater.blurb,
      grid: greaterPotionSprite(),
      have: `ON YOUR BELT · ${state.potions + (state.greaterPotions ?? 0)} / ${state.belt}`,
      room: state.belt - state.potions - (state.greaterPotions ?? 0),
    },
    {
      key: "revive",
      name: WARES.revive.name,
      blurb: WARES.revive.blurb,
      grid: reviveScroll(),
      have: `IN YOUR SCROLL CASE · ${state.revives ?? 0} / ${config.maxRevives ?? 3}`,
      room: (config.maxRevives ?? 3) - (state.revives ?? 0),
    },
    {
      key: "recall",
      name: WARES.recall.name,
      blurb: WARES.recall.blurb,
      grid: recallScroll(),
      have: `IN YOUR SCROLL CASE · ${state.recalls ?? 0} / ${config.maxRecalls ?? 5}`,
      room: (config.maxRecalls ?? 5) - (state.recalls ?? 0),
    },
  ];
  return (
    <>
      <div className={styles.marketHead}>
        <Sprite grid={priestSprite()} scale={2} label="Sister Maren" />
        <p className={styles.quote}>
          "I used to be a pirate. They held me in a cell on Gullrock, same place they held you. I had time to think in there.
          When I got out, I lit my first candle here. Now I light one for each of you at the lift bell."
        </p>
        <Purse coins={state.coins} />
      </div>
      <span className={styles.eyebrow}>Blessings</span>
      <span className={styles.dim}>
        Each runs on the real clock from the moment it's given, in the mine or out. Buy more to add time, up to {maxMin} minutes.
      </span>
      <div className={styles.pets}>
        {(Object.keys(BLESSINGS) as (keyof typeof BLESSINGS)[]).map((key) => {
          const b = BLESSINGS[key];
          const left = state.blessings?.[key] ?? 0;
          return (
            <div key={key} className={styles.pet}>
              <Sprite grid={EFFECT_ART[key].grid} scale={5} label={b.name} />
              <div className={styles.petBody}>
                <b className={styles.pixel}>{b.name}</b>
                <span className={styles.dim}>{b.blurb}</span>
                <span className={styles.petMeta}>{left > 0 ? `ACTIVE · ${minutesLeft(left)} LEFT` : "NOT ACTIVE"}</span>
                <div className={styles.btnRow}>
                  {[1, 5, 10].map((m) => {
                    const price = prices[`${key}-${m}`] ?? 0;
                    const over = left + m * 60_000 > maxMin * 60_000;
                    return (
                      <button
                        key={m}
                        type="button"
                        className={`${m === 1 ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.actBtn}`}
                        disabled={busy || over || state.coins < price}
                        title={over ? `A blessing can't hold more than ${maxMin} minutes.` : undefined}
                        onClick={() => void run(() => churchBuy(`${key}-${m}`), () => `${b.name}: +${m} min`)}
                      >
                        {m} min · {compact(price)}c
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
              <Sprite grid={w.grid} scale={w.key === "holyTorch" ? 4 : 6} label={w.name} />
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
                      onClick={() => void run(() => churchBuy(w.key, n), () => `Bought ${n} × ${w.name}`)}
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
            <Sprite grid={item("satchel", 7)} scale={3} />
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
                      onClick={() => void run(() => churchBuy("bombPouch"), () => "Bomb Pouch unlocked")}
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
      <p className={styles.quote}>{line}</p>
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
                <Sprite grid={resourceOf(config, o.key).grid} scale={1} />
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
            (key === "potion" && state.potions + (state.greaterPotions ?? 0) >= state.belt) || (key === "torch" && state.torchStock >= config.maxTorchStock);
          const ware = WARES[key];
          return (
            <div key={key} className={`${styles.pet} ${SPELLS.has(key) || MOSS_ONLY.has(key) ? styles.petActive : ""}`}>
              <Sprite grid={WARE_ART[key]?.() ?? potionSprite()} scale={key === "torch" || key === MAGMA_CORE ? 4 : 6} label={ware?.name ?? key} />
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
