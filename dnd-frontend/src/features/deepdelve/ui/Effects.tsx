import { EFFECT_ART } from "@features/deepdelve/art/status";
import { type Torchlight, torchlightAt, torchRestLeft } from "@features/deepdelve/engine/lighting";
import type { EffectKey, Game } from "@features/deepdelve/engine/model";
import { effects } from "@features/deepdelve/engine/playerEffects";
import { Sprite } from "@features/deepdelve/ui/Sprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { Tooltip } from "@mantine/core";
import { type CSSProperties, type RefObject, useEffect, useRef, useState } from "react";

type Shown = { key: EffectKey; left: number; total: number };

type Recovery = { light: Torchlight; poisoned: boolean; wait: number };

const RECOVERY_ART = {
  regular: { name: "Torchlight", color: "#ff7777", glyph: "+" },
  lift: { name: "Lift torchlight", color: "#ff7777", glyph: "+" },
  holy: { name: "Holy torchlight", color: "#7dd3fc", glyph: "++" },
};

const clock = (ms: number) => {
  if (ms < 60_000) return `${Math.ceil(ms / 1000)}`;
  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return `${minutes}m`;
  const hours = `${Math.floor(minutes / 60)}h`;
  return minutes % 60 ? `${hours} ${minutes % 60}m` : hours;
};

function RecoveryBadge({ light, poisoned, wait }: Recovery) {
  const { name, color, glyph } = RECOVERY_ART[light];
  const paused = poisoned || wait > 0;
  const detail = poisoned
    ? "Poison blocks healing."
    : wait > 0
      ? `Torch healing resumes in ${wait}s if you avoid damage.`
      : light === "regular"
        ? "Rest here to restore health."
        : "Rest here to restore health twice as fast as at a regular torch.";
  return (
    <Tooltip
      multiline
      w={220}
      withArrow
      position="top"
      label={
        <>
          <b>{name}</b> · {detail}
        </>
      }
    >
      <div
        className={`${styles.effect} ${styles.recoveryEffect}`}
        style={{ "--fx": color } as CSSProperties}
        data-paused={paused || undefined}
        role="img"
        aria-label={`${name}. ${detail}`}
      >
        <span className={styles.recoveryGlyph} aria-hidden="true">
          {glyph}
        </span>
        {!poisoned && wait > 0 && (
          <span className={styles.effectTime} aria-hidden="true">
            {wait}s
          </span>
        )}
      </div>
    </Tooltip>
  );
}

export function Effects({ gameRef }: { gameRef: RefObject<Game | null> }) {
  const [shown, setShown] = useState<Shown[]>([]);
  const [recovery, setRecovery] = useState<Recovery | null>(null);
  const totals = useRef(new Map<EffectKey, number>());

  useEffect(() => {
    const id = setInterval(() => {
      const g = gameRef.current;
      const now = g ? effects(g) : [];
      const light = g && !g.camp && !g.fainted && !g.riding ? torchlightAt(g, g.player.x, g.player.y - 1) : null;
      const field =
        g && light ? { light, poisoned: g.now < g.player.poisonUntil, wait: Math.ceil(torchRestLeft(g) / 1000) } : null;
      setRecovery((cur) =>
        cur?.light === field?.light && cur?.poisoned === field?.poisoned && cur?.wait === field?.wait ? cur : field,
      );
      const seen = totals.current;
      for (const k of [...seen.keys()]) if (!now.some((e) => e.key === k)) seen.delete(k);
      const next = now.map(({ key, left }) => {
        const prev = seen.get(key) ?? 0;
        const total = Math.max(left, prev);
        seen.set(key, total);
        return { key, left, total };
      });
      setShown((cur) => (cur.length === 0 && next.length === 0 ? cur : next));
    }, 100);
    return () => clearInterval(id);
  }, [gameRef]);

  if (!shown.length && !recovery) return null;
  return (
    <div className={styles.effects}>
      {recovery && <RecoveryBadge {...recovery} />}
      {shown.map(({ key, left, total }) => {
        const a = EFFECT_ART[key];
        return (
          <Tooltip
            key={key}
            multiline
            w={220}
            withArrow
            position="top"
            label={
              <>
                <b>{a.name}</b> · {a.does}
              </>
            }
          >
            <div
              className={styles.effect}
              data-effect={key}
              style={{ "--fx": a.color } as CSSProperties}
              role="img"
              aria-label={`${a.name}, ${clock(left)}${left >= 60_000 ? "" : "s"} left`}
            >
              <div className={styles.effectLeft} style={{ width: `${(1 - left / total) * 100}%` }} />
              <Sprite grid={a.grid} scale={2} />
              {(key === "burn" || key === "grab") && <span className={styles.effectName}>{a.name}</span>}
              <span className={styles.effectTime}>{clock(left)}</span>
            </div>
          </Tooltip>
        );
      })}
    </div>
  );
}
