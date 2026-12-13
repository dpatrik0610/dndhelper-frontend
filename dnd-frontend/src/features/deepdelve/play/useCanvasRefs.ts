import type { Aim, Game, Keys } from "@features/deepdelve/engine/model";
import { useRef } from "react";

export const NO_KEYS: Keys = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  attack: false,
  dash: false,
};

export function useCanvasRefs() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLCanvasElement>(null);
  const hpRef = useRef<HTMLDivElement>(null);
  const hpText = useRef<HTMLSpanElement>(null);
  const hpLag = useRef<HTMLDivElement>(null);
  const hpBar = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const resizeRef = useRef<(() => void) | null>(null);
  const keys = useRef<Keys>({ ...NO_KEYS });
  const aim = useRef<Aim>(null);
  const cam = useRef({ camX: 0, camY: 0 });
  const boltRef = useRef<HTMLDivElement>(null);
  const dragonFireballRef = useRef<HTMLDivElement>(null);
  const starfallRef = useRef<HTMLDivElement>(null);
  return {
    stageRef,
    canvasRef,
    textRef,
    hpRef,
    hpText,
    hpLag,
    hpBar,
    flashRef,
    gameRef,
    resizeRef,
    keys,
    aim,
    cam,
    boltRef,
    dragonFireballRef,
    starfallRef,
  };
}

export type CanvasRefs = ReturnType<typeof useCanvasRefs>;
