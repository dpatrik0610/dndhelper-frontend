import { buyPet, craftGear, upgradeForge } from "@features/deepdelve/api/client";
import type { MiningState, SlotKey } from "@features/deepdelve/api/types";
import { type Goal, goalResources, goalsFor } from "@features/deepdelve/domain/goals";
import { canAfford, compact } from "@features/deepdelve/domain/progression";
import { resourceOf } from "@features/deepdelve/domain/resources";
import { FallScreen } from "@features/deepdelve/ui/FallScreen";
import { Cost } from "@features/deepdelve/ui/menu/Cost";
import type { MenuProps, TripReport } from "@features/deepdelve/ui/menu/types";
import { useMenuAction } from "@features/deepdelve/ui/menu/useMenuAction";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { useState } from "react";

const GOAL_ACTIONS: Record<Goal["kind"], [string, (name: string) => string, (key: string) => Promise<MiningState>]> = {
  gear: ["Forge it", (name) => `Forge the ${name}?`, (key) => craftGear(key as SlotKey)],
  forge: ["Rebuild", (name) => `Rebuild into the ${name}?`, () => upgradeForge()],
  pet: ["Adopt", (name) => `Adopt the ${name}?`, (key) => buyPet(key)],
};

export function TripSummary({
  config,
  state,
  onState,
  report,
  onClose,
}: MenuProps & { report: TripReport; onClose: () => void }) {
  const { busy, run } = useMenuAction(onState);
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
                  <MaterialSprite art={r.art} scale={2} />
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
              Just ideas for what your stores can pay for now. Nothing is bought until you confirm, and you can always
              spend your ore at the smithy, the forge or the pet shop instead.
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
                      <button
                        type="button"
                        className={`glass-btn-secondary ${styles.actBtn}`}
                        onClick={() => setConfirming(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className={`glass-btn-primary ${styles.actBtn}`}
                        disabled={busy}
                        onClick={() => {
                          setConfirming(null);
                          void run(
                            () => act(g.key),
                            () => `${g.name} is yours`,
                          );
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
