import type { MiningConfig, MiningTrip } from "@features/deepdelve/api/types";
import { viewOf } from "@features/deepdelve/domain/progression";
import { type FrameEvents, startFrameLoop } from "@features/deepdelve/play/frameLoop";
import { startGame } from "@features/deepdelve/play/gameSetup";
import { bindGameInput, type KeyboardActions } from "@features/deepdelve/play/keyboard";
import type { CanvasRefs } from "@features/deepdelve/play/useCanvasRefs";
import type { MiningTripSession } from "@features/deepdelve/play/useMiningTrip";
import type { DelverSprites } from "@features/deepdelve/render/delverSprites";
import { createRenderer } from "@features/deepdelve/render/renderer";
import { FINE } from "@features/deepdelve/render/sprites";
import { useEffect, useRef } from "react";

const FLUSH_MS = 1000;

interface DelveCanvasOptions {
  refs: CanvasRefs;
  config: MiningConfig;
  delverSprites: DelverSprites;
  trip: MiningTrip | null;
  setBonus: number;
  gameSession: MiningTripSession;
  startedRef: React.RefObject<boolean>;
  winter: React.RefObject<boolean>;
  events: FrameEvents & KeyboardActions;
}

export function useDelveCanvas({
  refs,
  config,
  delverSprites,
  trip,
  setBonus,
  gameSession,
  startedRef,
  winter,
  events,
}: DelveCanvasOptions) {
  const firstLoad = useRef(true);
  const { stateRef, downedRef, savePending, flush } = gameSession;
  const { keys, aim, canvasRef, textRef, stageRef, gameRef, resizeRef } = refs;
  const currentRefs = useRef(refs);
  currentRefs.current = refs;
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const persistence = useRef({ savePending, flush });
  persistence.current = { savePending, flush };

  useEffect(() => {
    if (setBonus >= 0) resizeRef.current?.();
  }, [resizeRef, setBonus]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const text = textRef.current;
    const stage = stageRef.current;
    if (!canvas || !text || !stage) return;
    const s = stateRef.current;
    const g = startGame(config, s, trip, !trip && firstLoad.current);
    firstLoad.current = false;
    gameRef.current = g;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = createRenderer(canvas, delverSprites, text, calm);

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const scale =
        Math.max(2, Math.min(4, Math.round(Math.min(w / 420, h / 220)))) / viewOf(stateRef.current.stats.setBonus);
      canvas.width = Math.ceil(w / scale) * FINE;
      canvas.height = Math.ceil(h / scale) * FINE;
      canvas.style.width = `${(canvas.width / FINE) * scale}px`;
      canvas.style.height = `${(canvas.height / FINE) * scale}px`;
      const dpr =
        (window.devicePixelRatio || 1) * ((stage as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1);
      text.width = Math.round((canvas.width / FINE) * scale * dpr);
      text.height = Math.round((canvas.height / FINE) * scale * dpr);
      text.style.width = canvas.style.width;
      text.style.height = canvas.style.height;
    };
    resize();
    resizeRef.current = resize;
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    const stopFrame = startFrameLoop({
      g,
      draw,
      calm,
      refs: currentRefs.current,
      startedRef,
      winter,
      stateRef,
      downedRef,
      events: eventsRef,
    });
    const unbindInput = bindGameInput({ g, keys, aim, startedRef, downedRef, stateRef, winter, actions: eventsRef });
    const saveOnHide = () => persistence.current.savePending(g, true);
    window.addEventListener("pagehide", saveOnHide);
    const id = setInterval(() => void persistence.current.flush(), FLUSH_MS);

    return () => {
      stopFrame();
      stage.removeAttribute("data-burning");
      ro.disconnect();
      resizeRef.current = null;
      clearInterval(id);
      unbindInput();
      window.removeEventListener("pagehide", saveOnHide);
      persistence.current.savePending(g);
      gameRef.current = null;
    };
  }, [
    aim,
    canvasRef,
    config,
    delverSprites,
    downedRef,
    gameRef,
    keys,
    resizeRef,
    stageRef,
    startedRef,
    stateRef,
    textRef,
    trip,
    winter,
  ]);
}
