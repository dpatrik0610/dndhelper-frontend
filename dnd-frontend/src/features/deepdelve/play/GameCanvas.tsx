import type { Aim } from "@features/deepdelve/engine/model";
import { castBolt } from "@features/deepdelve/engine/projectiles";
import { T } from "@features/deepdelve/engine/tiles";
import type { CanvasRefs } from "@features/deepdelve/play/useCanvasRefs";
import { FINE } from "@features/deepdelve/render/sprites";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

interface GameCanvasProps {
  refs: CanvasRefs;
  started: boolean;
  begin: () => void;
}

export function GameCanvas({ refs, started, begin }: GameCanvasProps) {
  const { aim, cam, canvasRef, textRef, gameRef, flashRef } = refs;
  const aimAt = (e: React.PointerEvent<HTMLCanvasElement>): Aim => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return {
      x: (((e.clientX - r.left) / r.width) * (c.width / FINE) + cam.current.camX) / T,
      y: (((e.clientY - r.top) / r.height) * (c.height / FINE) + cam.current.camY) / T,
    };
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        aria-label="The game. A and D walk and dig, Space jumps, S digs down, W climbs, click or Enter attacks."
        onPointerDown={(e) => {
          if (e.button === 2) {
            e.preventDefault();
            if (gameRef.current) castBolt(gameRef.current, aimAt(e));
            return;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          aim.current = aimAt(e);
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={(e) => {
          const a = aimAt(e);
          if (aim.current) aim.current = a;
          if (gameRef.current) gameRef.current.hover = a;
        }}
        onPointerLeave={() => {
          if (gameRef.current) gameRef.current.hover = null;
        }}
        onPointerUp={() => {
          aim.current = null;
        }}
        onPointerCancel={() => {
          aim.current = null;
        }}
      />

      <canvas ref={textRef} className={`${styles.canvas} ${styles.textLayer}`} aria-hidden />
      {!started && (
        <button type="button" className={styles.startScreen} onClick={begin}>
          <span className={styles.eyebrow}>Saltbell Isle · beneath the Anvil</span>
          <span className={styles.startTitle}>The Deepdelve</span>
          <span className={styles.startHint}>Click to start</span>
          <span className={styles.dim}>or press any key</span>
        </button>
      )}
      <div ref={flashRef} className={styles.hurtFlash} aria-hidden />
    </>
  );
}
