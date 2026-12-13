import type { MiningState } from "@features/deepdelve/api/types";
import { play } from "@features/deepdelve/audio/sound";
import { compact } from "@features/deepdelve/domain/progression";
import { stationAt } from "@features/deepdelve/engine/camp";
import { step } from "@features/deepdelve/engine/clock";
import type { Game, Station } from "@features/deepdelve/engine/model";
import { BOLT_MS } from "@features/deepdelve/engine/projectiles";
import { type CanvasRefs, NO_KEYS } from "@features/deepdelve/play/useCanvasRefs";
import type { MiningTripSession } from "@features/deepdelve/play/useMiningTrip";
import type { createRenderer } from "@features/deepdelve/render/renderer";
import { pushNote } from "@features/deepdelve/ui/notes";
import type { RefObject } from "react";

const LOW_HP = 0.3;
const STEP_MS = 1000 / 60;

export interface FrameEvents {
  onState: (state: MiningState) => void;
  setNear: (station: Station | null) => void;
  setOpened: (station: Station | null) => void;
  setAsleep: (asleep: boolean) => void;
  setReading: (page: number) => void;
  setPotions: (count: number) => void;
  setGreater: (count: number) => void;
  setBombs: (count: number) => void;
  setTorchesLeft: (count: number) => void;
  setHolyTorchesLeft: (count: number) => void;
  setSealNear: (near: boolean) => void;
  setFall: MiningTripSession["setFall"];
  finish: MiningTripSession["finish"];
}

interface FrameLoopOptions {
  g: Game;
  draw: ReturnType<typeof createRenderer>;
  calm: boolean;
  refs: CanvasRefs;
  startedRef: RefObject<boolean>;
  winter: RefObject<boolean>;
  stateRef: RefObject<MiningState>;
  downedRef: RefObject<boolean>;
  events: RefObject<FrameEvents>;
}

export function startFrameLoop({
  g,
  draw,
  calm,
  refs,
  startedRef,
  winter,
  stateRef,
  downedRef,
  events,
}: FrameLoopOptions) {
  const { keys, aim, cam } = refs;
  const projectHud = createHudUpdater(g, refs, stateRef, winter, downedRef, calm);
  let raf = 0;
  let last = performance.now();
  let acc = 0;
  const frame = (now: number) => {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP_MS) {
      if (startedRef.current) step(g, STEP_MS, keys.current, aim.current);
      else {
        g.now += STEP_MS;
        g.lastInput = g.now;
      }
      acc -= STEP_MS;
    }
    for (const name of g.sfx) play(name);
    g.sfx.length = 0;
    for (const n of g.notes) pushNote(n);
    g.notes.length = 0;
    cam.current = draw(g, winter.current);
    projectHud(events.current);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

function createHudUpdater(
  g: Game,
  refs: CanvasRefs,
  stateRef: RefObject<MiningState>,
  winter: RefObject<boolean>,
  downedRef: RefObject<boolean>,
  calm: boolean,
) {
  const { aim, keys, stageRef, hpRef, hpLag, hpBar, hpText, flashRef, boltRef, dragonFireballRef, starfallRef } = refs;
  let wasNear: Station | null = null;
  let wasAsleep = false;
  let fainted = false;
  let wasSeal = false;
  let wasPotions = g.potions;
  let wasBombs = -1;
  let wasGreater = -1;
  let wasTorches = -1;
  let wasHolyTorches = -1;
  let seenHurt = g.player.lastHurt;
  let wasLow = false;
  let wasBurning = false;
  return ({
    onState,
    setNear,
    setOpened,
    setAsleep,
    setReading,
    setPotions,
    setGreater,
    setBombs,
    setTorchesLeft,
    setHolyTorchesLeft,
    setSealNear,
    setFall,
    finish,
  }: FrameEvents) => {
    const frac = Math.max(0, g.player.hp / g.stats.maxHp);
    if (hpRef.current) hpRef.current.style.width = `${frac * 100}%`;
    if (hpLag.current) hpLag.current.style.width = `${frac * 100}%`;
    const burning = !g.camp && !g.fainted && g.now < g.player.burnUntil;
    if (burning !== wasBurning) {
      wasBurning = burning;
      stageRef.current?.toggleAttribute("data-burning", burning);
    }
    if (g.player.lastHurt !== seenHurt) {
      seenHurt = g.player.lastHurt;
      if (seenHurt && !calm) {
        flashRef.current?.animate([{ opacity: burning ? 0.65 : 0.8 }, { opacity: 0 }], {
          duration: 360,
          easing: "ease-out",
        });
        hpBar.current?.animate(
          [
            { transform: "translateX(-4px)" },
            { transform: "translateX(4px)" },
            { transform: "translateX(-2px)" },
            { transform: "none" },
          ],
          { duration: 260 },
        );
      }
    }
    const low = frac > 0 && frac < LOW_HP;
    if (low !== wasLow) {
      wasLow = low;
      hpBar.current?.toggleAttribute("data-low", low);
    }
    if (hpText.current) hpText.current.textContent = `${compact(Math.ceil(g.player.hp))} / ${compact(g.stats.maxHp)}`;
    const n = stationAt(g, winter.current);
    if (n !== wasNear) {
      wasNear = n;
      setNear(n);
      setOpened(null);
    }
    if (g.asleep !== wasAsleep) {
      wasAsleep = g.asleep;
      setAsleep(g.asleep);
    }
    if (g.found) {
      const n = g.found;
      g.found = 0;
      setReading(n);
      const s = stateRef.current;
      if (!s.pages.includes(n)) onState({ ...s, pages: [...s.pages, n] });
    }
    if (g.potions !== wasPotions) {
      wasPotions = g.potions;
      setPotions(g.potions);
    }
    if ((g.greater ?? 0) !== wasGreater) {
      wasGreater = g.greater ?? 0;
      setGreater(wasGreater);
    }
    if ((g.bombs ?? 0) !== wasBombs) {
      wasBombs = g.bombs ?? 0;
      setBombs(wasBombs);
    }
    if (boltRef.current) boltRef.current.style.height = `${Math.max(0, (g.nextBolt - g.now) / BOLT_MS) * 100}%`;
    if (dragonFireballRef.current)
      dragonFireballRef.current.style.height = `${Math.max(0, (g.nextDragonFireball - g.now) / 60_000) * 100}%`;
    if (starfallRef.current)
      starfallRef.current.style.height = `${Math.max(0, (g.nextStarfall - g.now) / 90_000) * 100}%`;
    if (g.torchStock !== wasTorches) {
      wasTorches = g.torchStock;
      setTorchesLeft(wasTorches);
    }
    if (g.holyTorchStock !== wasHolyTorches) {
      wasHolyTorches = g.holyTorchStock;
      setHolyTorchesLeft(wasHolyTorches);
    }
    const sn = !g.camp && g.player.y >= g.H - 4;
    if (sn !== wasSeal) {
      wasSeal = sn;
      setSealNear(sn);
    }
    if (g.fainted && !fainted) {
      fainted = true;
      keys.current = { ...NO_KEYS };
      aim.current = null;
      if (!g.camp && (stateRef.current.revives ?? 0) > 0) {
        downedRef.current = true;
        setFall("choice");
      } else void finish(true);
    } else if (!g.fainted && fainted) fainted = false;
  };
}
