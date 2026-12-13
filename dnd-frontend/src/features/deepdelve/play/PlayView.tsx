import { equipGear, followPet } from "@features/deepdelve/api/client";
import { play, preloadSounds, startMusic, stopMusic } from "@features/deepdelve/audio/sound";
import { useChristmasDay } from "@features/deepdelve/play/useChristmasDay";
import { isActive } from "@features/deepdelve/domain/jobs";
import { total } from "@features/deepdelve/domain/progression";
import { dreamsFor, engraving } from "@features/deepdelve/domain/story";
import type { Station } from "@features/deepdelve/engine/model";
import { DelveHud, type Panel } from "@features/deepdelve/play/DelveHud";
import { DelveSatchel } from "@features/deepdelve/play/DelveSatchel";
import { FallPrompt } from "@features/deepdelve/play/FallPrompt";
import { GameCanvas } from "@features/deepdelve/play/GameCanvas";
import { StationMenu } from "@features/deepdelve/play/StationMenu";
import { useCampState } from "@features/deepdelve/play/useCampState";
import { NO_KEYS, useCanvasRefs } from "@features/deepdelve/play/useCanvasRefs";
import { useDelveCanvas } from "@features/deepdelve/play/useDelveCanvas";
import { useLoadout } from "@features/deepdelve/play/useLoadout";
import { useMiningTrip } from "@features/deepdelve/play/useMiningTrip";
import type { DelverSprites } from "@features/deepdelve/render/delverSprites";
import { Effects } from "@features/deepdelve/ui/Effects";
import { Hotbar } from "@features/deepdelve/ui/hotbar/Hotbar";
import { LedgerPage } from "@features/deepdelve/ui/menu/LedgerPage";
import { TripSummary } from "@features/deepdelve/ui/menu/TripSummary";
import type { MenuProps } from "@features/deepdelve/ui/menu/types";
import { NoteLog } from "@features/deepdelve/ui/NoteLog";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { useCallback, useEffect, useRef, useState } from "react";

const GOAL_OPEN_KEY = "deepdelve-goal-open";
const JOBS_OPEN_KEY = "deepdelve-jobs-open";

export function PlayView({ delverSprites, ...props }: MenuProps & { delverSprites: DelverSprites }) {
  const { config, state, onState } = props;
  const trip = state.trip;
  const christmasDay = useChristmasDay(state.christmas);
  const winter = useRef(christmasDay > 0);
  useEffect(() => {
    winter.current = christmasDay > 0;
  }, [christmasDay]);
  const refs = useCanvasRefs();
  const { stageRef, keys, aim, gameRef, boltRef, dragonFireballRef, starfallRef, hpBar, hpLag, hpRef, hpText } = refs;
  const [near, setNear] = useState<Station | null>(null);
  const [opened, setOpened] = useState<Station | null>(null);
  const [asleep, setAsleep] = useState(false);
  const [reading, setReading] = useState(0);
  const [sealNear, setSealNear] = useState(false);
  const [dream, setDream] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [started, setStarted] = useState(false);
  const startedRef = useRef(false);
  const begin = useRef(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    setStarted(true);
    startMusic();
    play("lift");
  }).current;
  const [goalOpen, setGoalOpen] = useState(() => localStorage.getItem(GOAL_OPEN_KEY) !== "0");
  const [jobsOpen, setJobsOpen] = useState(() => localStorage.getItem(JOBS_OPEN_KEY) !== "0");
  const showJobs = (open: boolean) => {
    setJobsOpen(open);
    localStorage.setItem(JOBS_OPEN_KEY, open ? "1" : "0");
  };
  const hasJobs = (state.quests ?? []).some(isActive);
  const togglePanel = (p: Panel) => setPanel((cur) => (cur === p ? null : p));
  const openChristmas = useCallback(() => {
    keys.current = { ...NO_KEYS };
    aim.current = null;
    setOpened(null);
    setPanel("christmas");
  }, [aim, keys]);
  const showGoal = (open: boolean) => {
    setGoalOpen(open);
    localStorage.setItem(GOAL_OPEN_KEY, open ? "1" : "0");
  };
  const loadout = useLoadout(config, state, gameRef, startedRef);
  const {
    potions,
    greater,
    drink,
    pickDrink,
    bombs,
    torchesLeft,
    holyTorchesLeft,
    torch,
    canSwitchTorch,
    pickTorch,
    plantTorch,
  } = loadout;
  const session = useMiningTrip(props, gameRef, loadout.setPotions);
  const { satchel, depth, report, setReport, finish, swap } = session;
  useEffect(() => {
    if (!asleep) return;
    const dreams = dreamsFor(state.deepestDepth);
    const pick = () => setDream(dreams[Math.floor(Math.random() * dreams.length)]);
    pick();
    const id = setInterval(pick, 15_000);
    return () => clearInterval(id);
  }, [asleep, state.deepestDepth]);

  useEffect(() => {
    preloadSounds();
    return stopMusic;
  }, []);
  useCampState(gameRef, config, state);
  const closePanel = () => setPanel(null);
  const dismissPanels = () => {
    setReading(0);
    setReport(null);
    closePanel();
    setOpened(null);
  };
  useDelveCanvas({
    refs,
    config,
    delverSprites,
    trip,
    setBonus: state.stats.setBonus,
    gameSession: session,
    startedRef,
    winter,
    events: {
      onState,
      setNear,
      setOpened,
      setAsleep,
      setReading,
      setSealNear,
      setFall: session.setFall,
      setPotions: loadout.setPotions,
      setGreater: loadout.setGreater,
      setBombs: loadout.setBombs,
      setTorchesLeft: loadout.setTorchesLeft,
      setHolyTorchesLeft: loadout.setHolyTorchesLeft,
      finish,
      rideTo: session.rideTo,
      standUp: session.standUp,
      begin,
      dismissPanels,
      plantTorch,
      openChristmas,
      toggleStation: (station) => setOpened((current) => (current === station ? null : station)),
    },
  });

  const carried = total(satchel);
  const maxCarry = Math.floor(state.stats.capacity * config.overload);
  const showChristmas = started && !trip && christmasDay > 0;

  return (
    <div className={styles.frame}>
      <div ref={stageRef} className={styles.stage}>
        <GameCanvas refs={refs} started={started} begin={begin} />
        <DelveSatchel
          config={config}
          state={state}
          session={session}
          carried={carried}
          maxCarry={maxCarry}
          open={panel === "drop"}
          toggle={() => togglePanel("drop")}
          close={closePanel}
        />
        <NoteLog />
        <DelveHud
          {...props}
          session={session}
          christmasDay={christmasDay}
          showChristmas={showChristmas}
          near={near}
          openChristmas={openChristmas}
          panel={panel}
          togglePanel={togglePanel}
          closePanel={closePanel}
          jobsOpen={jobsOpen}
          hasJobs={hasJobs}
          showJobs={showJobs}
          goalOpen={goalOpen}
          showGoal={showGoal}
          carried={carried}
          maxCarry={maxCarry}
          canSwitchTorch={canSwitchTorch}
        />
        <StationMenu
          {...props}
          session={session}
          near={near}
          opened={opened}
          setOpened={setOpened}
          openChristmas={openChristmas}
          carried={carried}
          potions={potions}
          torchesLeft={torchesLeft}
          holyTorchesLeft={holyTorchesLeft}
        />
        {trip && (
          <FallPrompt fall={session.fall} finish={finish} standUp={session.standUp} revives={state.revives ?? 0} />
        )}

        {reading > 0 && trip && (
          <section className={styles.found} aria-label="A ledger page">
            <LedgerPage n={reading} />
            <button type="button" className={`glass-btn-secondary ${styles.actBtn}`} onClick={() => setReading(0)}>
              Tuck it in your satchel (Esc)
            </button>
          </section>
        )}

        <Hotbar
          config={config}
          state={state}
          potions={potions}
          greater={greater}
          drink={drink}
          onDrink={pickDrink}
          bombs={bombs}
          torchesLeft={trip ? torchesLeft : state.torchStock}
          holyTorchesLeft={trip ? holyTorchesLeft : (state.holyTorchStock ?? 0)}
          torch={torch}
          canSwitchTorch={canSwitchTorch}
          onTorch={pickTorch}
          onPlaceTorch={plantTorch}
          inMine={!!trip}
          boltRef={boltRef}
          dragonFireballRef={dragonFireballRef}
          starfallRef={starfallRef}
          onEquip={(slot, tier) => swap(() => equipGear(slot, tier))}
          onPet={(key) => swap(() => followPet(key))}
          onRecall={() => void finish(false, 0, true)}
          top={
            <>
              <Effects gameRef={gameRef} />
              <div className={styles.hpDock}>
                <span className={styles.hudLabel}>Health</span>
                <div ref={hpBar} className={`${styles.bar} ${styles.hpBar}`}>
                  <div ref={hpLag} className={styles.hpLag} />
                  <div ref={hpRef} className={styles.hpFill} />
                </div>
                <span ref={hpText} className={styles.barText} />
              </div>
            </>
          }
        />

        {report && !trip && <TripSummary {...props} report={report} onClose={() => setReport(null)} />}

        {sealNear && trip && (
          <div className={styles.sealNote}>
            <span className={styles.eyebrow}>
              {depth < 10 ? "Carved into the seal below" : "The bottom of the world"}
            </span>
            <span>{engraving(depth)}</span>
          </div>
        )}

        {asleep && (
          <div className={styles.napNote}>
            <span className={styles.eyebrow}>Zzz… dreaming</span>
            <span className={styles.dream}>{dream}</span>
            <span className={styles.dim}>Press any key to wake up.</span>
          </div>
        )}
      </div>
    </div>
  );
}
