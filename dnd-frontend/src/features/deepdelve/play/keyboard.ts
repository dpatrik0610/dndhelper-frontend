import type { MiningState } from "@features/deepdelve/api/types";
import { startMusic } from "@features/deepdelve/audio/sound";
import { stationAt } from "@features/deepdelve/engine/camp";
import { bombKey } from "@features/deepdelve/engine/charges";
import type { Aim, Game, Keys, Station } from "@features/deepdelve/engine/model";
import { drinkPotion } from "@features/deepdelve/engine/playerEffects";
import { castBolt, castDragonFireball, castStarfall } from "@features/deepdelve/engine/projectiles";
import { noteInput } from "@features/deepdelve/engine/playerEffects";
import { NO_KEYS } from "@features/deepdelve/play/useCanvasRefs";
import type { MiningTripSession } from "@features/deepdelve/play/useMiningTrip";
import type { RefObject } from "react";

const KEYMAP: Partial<Record<string, keyof Keys>> = {
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  KeyW: "up",
  ArrowUp: "up",
  KeyS: "down",
  ArrowDown: "down",
  Space: "jump",
  Enter: "attack",
  NumpadEnter: "attack",
  ShiftLeft: "dash",
  ShiftRight: "dash",
};

const ignoreKeys = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  if (t?.closest?.("input, textarea, select, [contenteditable], [role='dialog']")) return true;
  return (e.code === "Enter" || e.code === "Space" || e.code === "NumpadEnter") && !!t?.closest?.("button, a");
};

export interface KeyboardActions {
  finish: MiningTripSession["finish"];
  rideTo: MiningTripSession["rideTo"];
  standUp: MiningTripSession["standUp"];
  begin: () => void;
  dismissPanels: () => void;
  plantTorch: () => void;
  openChristmas: () => void;
  toggleStation: (station: Station) => void;
}

interface KeyboardOptions {
  g: Game;
  keys: RefObject<Keys>;
  aim: RefObject<Aim>;
  startedRef: RefObject<boolean>;
  downedRef: RefObject<boolean>;
  stateRef: RefObject<MiningState>;
  winter: RefObject<boolean>;
  actions: RefObject<KeyboardActions>;
}

const COMMANDS: Partial<Record<string, (options: KeyboardOptions) => void>> = {
  Escape: ({ actions, g }) => {
    actions.current.dismissPanels();
    g.bombArmed = false;
  },
  KeyT: ({ actions }) => actions.current.plantTorch(),
  KeyF: ({ g }) => castBolt(g, g.hover),
  KeyX: ({ g }) => (g.petActor?.key === "fox" ? castStarfall(g, g.hover) : castDragonFireball(g, g.hover)),
  KeyQ: ({ g }) => drinkPotion(g),
  KeyB: ({ g }) => bombKey(g),
  KeyR: ({ actions, g, stateRef }) => {
    if (!g.camp && (stateRef.current.recalls ?? 0) > 0) void actions.current.finish(false, 0, true);
  },
  KeyE: ({ actions, g, winter }) => {
    const station = stationAt(g, winter.current);
    if (station === "christmas") actions.current.openChristmas();
    else if (station === "lift" && !g.camp) void actions.current.finish(false);
    else if (station) actions.current.toggleStation(station);
  },
};

export function bindGameInput(options: KeyboardOptions) {
  const { g, keys, aim, startedRef, downedRef, actions } = options;
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    const { begin, standUp, rideTo } = actions.current;
    if (!startedRef.current) {
      if (down && !ignoreKeys(e) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        begin();
      }
      return;
    }
    if (down) {
      noteInput(g);
      startMusic();
    }
    if (ignoreKeys(e)) return;
    if (downedRef.current) {
      if (down && !e.repeat && e.code === "KeyR") void standUp(true);
      if (down && !e.repeat && (e.code === "KeyE" || e.code === "Escape")) void standUp(false);
      return;
    }
    if (g.fainted) return;
    const k = KEYMAP[e.code];
    if (k) {
      e.preventDefault();
      keys.current[k] = down;
    }
    if (!down || e.repeat) return;
    const command = COMMANDS[e.code];
    if (command) return command(options);
    const floor = /^Digit\d$/.test(e.code) ? Number(e.code.slice(5)) || 10 : 0;
    if (floor && stationAt(g) === "lift") void rideTo(floor);
  };
  const kd = onKey(true);
  const ku = onKey(false);
  const wake = () => {
    if (!startedRef.current) return;
    noteInput(g);
    startMusic();
  };
  const release = () => {
    keys.current = { ...NO_KEYS };
    aim.current = null;
  };
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);
  window.addEventListener("pointerdown", wake);
  window.addEventListener("wheel", wake, { passive: true });
  window.addEventListener("blur", release);
  return () => {
    window.removeEventListener("keydown", kd);
    window.removeEventListener("keyup", ku);
    window.removeEventListener("pointerdown", wake);
    window.removeEventListener("wheel", wake);
    window.removeEventListener("blur", release);
  };
}
