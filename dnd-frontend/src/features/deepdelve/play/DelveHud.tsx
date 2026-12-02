import { compact, total } from "@features/deepdelve/domain/progression";
import type { Station } from "@features/deepdelve/engine/model";
import type { MiningTripSession } from "@features/deepdelve/play/useMiningTrip";
import { CharacterPanel } from "@features/deepdelve/ui/CharacterPanel";
import { ChristmasCalendar } from "@features/deepdelve/ui/ChristmasCalendar";
import { LootPile } from "@features/deepdelve/ui/LootPile";
import { NextGoal } from "@features/deepdelve/ui/menu/NextGoal";
import { OrePouch } from "@features/deepdelve/ui/menu/OrePouch";
import { PanelHead } from "@features/deepdelve/ui/menu/PanelHead";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { QuestTracker } from "@features/deepdelve/ui/Quests";
import { SoundSettings } from "@features/deepdelve/ui/SoundSettings";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { TrophyPanel } from "@features/deepdelve/ui/Trophies";
import { IconSettings, IconTrophy, IconUserShield } from "@tabler/icons-react";

export type Panel = "pouch" | "controls" | "settings" | "trophies" | "character" | "drop" | "christmas";

interface DelveHudProps extends MenuProps {
  session: Pick<
    MiningTripSession,
    "achievements" | "onTakePile" | "pile" | "pileOpen" | "satchel" | "setPileOpen" | "trip"
  >;
  christmasDay: number;
  showChristmas: boolean;
  near: Station | null;
  openChristmas: () => void;
  panel: Panel | null;
  togglePanel: (panel: Panel) => void;
  closePanel: () => void;
  jobsOpen: boolean;
  hasJobs: boolean;
  showJobs: (open: boolean) => void;
  goalOpen: boolean;
  showGoal: (open: boolean) => void;
  carried: number;
  maxCarry: number;
  canSwitchTorch: boolean;
}

export function DelveHud({
  config,
  state,
  onState,
  session,
  christmasDay,
  showChristmas,
  near,
  openChristmas,
  panel,
  togglePanel,
  closePanel,
  jobsOpen,
  hasJobs,
  showJobs,
  goalOpen,
  showGoal,
  carried,
  maxCarry,
  canSwitchTorch,
}: DelveHudProps) {
  const { trip, satchel, pile, pileOpen, setPileOpen, onTakePile } = session;
  const { achievements, readAch, unlocked } = session.achievements;
  return (
    <div className={styles.hudRight} data-christmas={showChristmas || undefined}>
      <div className={styles.btnRow}>
        {showChristmas && near !== "christmas" && (
          <button
            type="button"
            className={`glass-btn-primary ${styles.hudBtn}`}
            aria-haspopup="dialog"
            onClick={openChristmas}
          >
            Christmas calendar
          </button>
        )}
        {trip && total(pile) > 0 && !pileOpen && (
          <button type="button" className={`glass-btn-primary ${styles.hudBtn}`} onClick={() => setPileOpen(true)}>
            Loot pile · {compact(total(pile))}
          </button>
        )}
        {!trip && (
          <button type="button" className={`glass-btn-secondary ${styles.hudBtn}`} onClick={() => togglePanel("pouch")}>
            {panel === "pouch" ? "Hide ore pouch" : "Ore pouch"}
          </button>
        )}
        {hasJobs && !jobsOpen && (
          <button type="button" className={`glass-btn-secondary ${styles.hudBtn}`} onClick={() => showJobs(true)}>
            Show jobs
          </button>
        )}
        {!goalOpen && (
          <button type="button" className={`glass-btn-secondary ${styles.hudBtn}`} onClick={() => showGoal(true)}>
            Show goal
          </button>
        )}
        <button
          type="button"
          className={`glass-btn-secondary ${styles.hudBtn}`}
          onClick={() => togglePanel("controls")}
        >
          {panel === "controls" ? "Hide controls" : "Show controls"}
        </button>
        <button
          type="button"
          className={`${panel === "character" ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.gearBtn}`}
          aria-label="Character"
          aria-pressed={panel === "character"}
          onClick={() => togglePanel("character")}
        >
          <IconUserShield size={18} />
        </button>
        <button
          type="button"
          className={`${panel === "trophies" ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.gearBtn}`}
          aria-label="Achievements"
          aria-pressed={panel === "trophies"}
          onClick={() => togglePanel("trophies")}
        >
          <IconTrophy size={18} />
        </button>
        <button
          type="button"
          className={`${panel === "settings" ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.gearBtn}`}
          aria-label="Settings"
          aria-pressed={panel === "settings"}
          onClick={() => togglePanel("settings")}
        >
          <IconSettings size={18} />
        </button>
      </div>

      {trip && pileOpen && total(pile) > 0 && (
        <LootPile
          key={JSON.stringify(pile)}
          config={config}
          pile={pile}
          carried={carried}
          capacity={state.stats.capacity}
          maxCarry={maxCarry}
          onTake={onTakePile}
          onClose={() => setPileOpen(false)}
        />
      )}

      {panel === "character" && <CharacterPanel config={config} state={state} onClose={closePanel} />}

      {panel === "trophies" && (
        <TrophyPanel list={achievements} read={readAch} unlocked={unlocked} onClose={closePanel} />
      )}

      {panel === "settings" && <SoundSettings onClose={closePanel} />}

      {showChristmas && state.christmas && (
        <ChristmasCalendar
          opened={panel === "christmas"}
          config={config}
          calendar={state.christmas}
          today={christmasDay}
          onState={onState}
          onClose={closePanel}
        />
      )}

      {panel === "controls" && (
        <section className={styles.hudPanel} aria-label="Controls">
          <PanelHead title="Controls" onClose={closePanel} />
          <span className={styles.dim}>
            {trip
              ? "Dig for ore and walk back to the lift to bank it. Break the gold-runed floor to go deeper."
              : "Walk to the lift, the forge, Thora's smithy or Pip's stall."}
          </span>
          <span className={styles.dim}>
            Monsters flash a red ! before they bite: step back or dash away. Every third hit in a row smashes, and hits
            from a jump land harder.
          </span>
          <div className={styles.keys}>
            <span>
              <kbd>A</kbd>
              <kbd>D</kbd> walk / dig sideways
            </span>
            <span>
              <kbd>Space</kbd> jump
            </span>
            <span>
              <kbd>S</kbd> dig down
            </span>
            <span>
              <kbd>W</kbd> climb, places a ladder
            </span>
            <span>
              <kbd>Click</kbd> or <kbd>Enter</kbd> attack and mine
            </span>
            <span>
              <kbd>X</kbd> or <kbd>Shift</kbd> dash on the ground or at the top of a jump. Dodges hits and strikes
              enemies in your path.
            </span>
            <span>
              <kbd>T</kbd> plant the selected torch{canSwitchTorch && ". Click the torch slot to switch."}
            </span>
            {state.firebolt && (
              <span>
                <kbd>F</kbd> or <kbd>Right-click</kbd> firebolt
              </span>
            )}
            <span>
              <kbd>Q</kbd> drink a potion
            </span>
            <span>
              <kbd>E</kbd> talk, use, or ride the lift up
            </span>
            <span>
              <kbd>1</kbd>–<kbd>0</kbd> at the lift: ride to that depth
            </span>
            <span>
              <kbd>Esc</kbd> close panels
            </span>
          </div>
        </section>
      )}

      {panel === "pouch" && !trip && (
        <section className={styles.hudPanel} aria-label="Ore pouch">
          <PanelHead title="Ore pouch" onClose={closePanel} />
          <OrePouch config={config} state={state} />
        </section>
      )}

      {goalOpen && (
        <NextGoal config={config} state={state} satchel={trip ? satchel : {}} onClose={() => showGoal(false)} />
      )}

      {hasJobs && jobsOpen && (
        <QuestTracker
          config={config}
          state={state}
          satchel={trip ? satchel : undefined}
          onClose={() => showJobs(false)}
        />
      )}
    </div>
  );
}
