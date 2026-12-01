import { type CSSProperties, type RefObject, useEffect, useRef, useState } from "react";
import { Tooltip } from "@mantine/core";
import { type Grid, raster } from "@features/mine/art/pixel";
import { type EffectKey, effects, type Game, torchlightAt, type Torchlight, torchRestLeft } from "@features/mine/engine";
import { Sprite } from "./Sprite";
import { BLESSINGS, YULETIDE_BLESSING } from "./story";
import styles from "./Mine.module.css";

export const EFFECT_ART: Record<EffectKey, { name: string; does: string; color: string; grid: Grid }> = {
  shield: {
    name: BLESSINGS.shield.name,
    does: BLESSINGS.shield.blurb,
    color: "#8ab0ff",
    grid: raster(["..xxxx..", ".xbbbbx.", "xbBbbbbx", "xbBbbbbx", "xbbbbbbx", ".xbbbbx.", "..xbbx..", "...xx..."], {
      x: "#2a3050",
      b: "#6a8ad8",
      B: "#c8e0ff",
    }),
  },
  regen: {
    name: BLESSINGS.regen.name,
    does: BLESSINGS.regen.blurb,
    color: "#ff8aa8",
    grid: raster([".xx..xx.", "xrRxxrrx", "xRrrrrrx", "xrrrrrrx", ".xrrrrx.", "..xrrx..", "...xx...", "........"], {
      x: "#3a1018",
      r: "#e04a6a",
      R: "#ffb0c0",
    }),
  },
  glow: {
    name: BLESSINGS.glow.name,
    does: BLESSINGS.glow.blurb,
    color: "#ffe066",
    grid: raster(["...y....", ".y.y.y..", "..YYY...", "yYWWWYy.", "..YYY...", ".y.y.y..", "...y....", "........"], {
      y: "#c9a04a",
      Y: "#ffe066",
      W: "#ffffff",
    }),
  },
  christmas: {
    name: YULETIDE_BLESSING.name,
    does: YULETIDE_BLESSING.blurb,
    color: "#bce5b2",
    grid: raster(["...g....", "..ggg...", ".gGggg..", "..grg...", "gggGggg.", ".ggrgg..", "....b...", "...bbb.."], {
      g: "#489464",
      G: "#bce5b2",
      r: "#f0a360",
      b: "#98704a",
    }),
  },
  poison: {
    name: "Poisoned",
    does: "Venom in your blood. You lose health and nothing heals you until it wears off.",
    color: "#7ee05a",
    grid: raster(["...x....", "..xgx...", ".xgGgx..", ".xgggx..", "xgGgggx.", "xgggggx.", ".xgggx..", "..xxx..."], {
      x: "#14240e",
      g: "#5cbf3a",
      G: "#c8ff9a",
    }),
  },
  burn: {
    name: "Burning",
    does: "You're on fire and lose health every second.",
    color: "#ff8a2a",
    grid: raster(["...x....", "..xox...", "..xoox..", ".xoOox..", ".xoOOox.", "xoOYOox.", "xoOYYOx.", ".xxxxx.."], {
      x: "#3a160a",
      o: "#e0501a",
      O: "#ffa040",
      Y: "#fff3a0",
    }),
  },
  slow: {
    name: "Slowed",
    does: "Your swings are slower.",
    color: "#ded3e8",
    grid: raster(["x..x...x", ".x.x..x.", "..xXxx..", "xxXWXxxx", "..xXxx..", ".x.x..x.", "x..x...x", "........"], {
      x: "#8a829e",
      X: "#b7a8cf",
      W: "#ffffff",
    }),
  },
  chill: {
    name: "Frost chilled",
    does: "Frost slows walking, climbing, and swinging.",
    color: "#9fe6ff",
    grid: raster(["...b....", ".b.b.b..", "..bbb...", "bbbWbbb.", "..bbb...", ".b.b.b..", "...b....", "........"], {
      b: "#7cc8e8",
      W: "#ffffff",
    }),
  },
  grab: {
    name: "Grabbed",
    does: "Alternate left and right quickly to break free of the mimic.",
    color: "#ff916f",
    grid: raster(["........", ".xxxxxx.", "xrRrRrRx", "xRrRrRrx", "xRrRrRrx", "xrRrRrRx", ".xxxxxx.", "........"], {
      x: "#462018",
      r: "#ba533c",
      R: "#ffe3af",
    }),
  },
  root: {
    name: "Engulfed",
    does: "Stuck inside the cube. You can't move until it lets go.",
    color: "#9be07a",
    grid: raster(["........", "..xxxx..", ".xsssSx.", "xsSssssx", "xssssssx", "xssssssx", ".xxxxxx.", "........"], {
      x: "#1e3a18",
      s: "#6ab84a",
      S: "#d4ffb0",
    }),
  },
  dim: {
    name: "Lantern guttered",
    does: "A draft choked your lantern. You see less until it flares back up.",
    color: "#c9b8ff",
    grid: raster(["..xxxx..", "..x..x..", ".xxxxxx.", ".xyYYyx.", ".xyYYyx.", ".xyyyyx.", ".xxxxxx.", "........"], {
      x: "#2a2238",
      y: "#6a5a90",
      Y: "#c9b8ff",
    }),
  },
};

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
        <span className={styles.recoveryGlyph} aria-hidden="true">{glyph}</span>
        {!poisoned && wait > 0 && <span className={styles.effectTime} aria-hidden="true">{wait}s</span>}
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
      const field = g && light ? { light, poisoned: g.now < g.player.poisonUntil, wait: Math.ceil(torchRestLeft(g) / 1000) } : null;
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
