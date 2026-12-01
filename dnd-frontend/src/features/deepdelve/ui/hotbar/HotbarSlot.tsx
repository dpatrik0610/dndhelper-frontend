import { type Grid, tint } from "@features/deepdelve/art/pixel";
import { Sprite } from "@features/deepdelve/ui/Sprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { Tooltip } from "@mantine/core";
import type { CSSProperties, ReactNode } from "react";

export function HotbarSlot({
  grid,
  empty,
  hotkey,
  count,
  tip,
  label,
  className,
  glow,
  active,
  onClick,
  children,
}: {
  grid: Grid;
  empty?: boolean;
  hotkey?: string;
  count?: string;
  tip: ReactNode;
  label: string;
  className?: string;
  glow?: string;
  active?: boolean;
  onClick?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className={styles.hotCell}>
      <kbd className={styles.hotKey} data-empty={!hotkey || undefined}>
        {hotkey ?? "·"}
      </kbd>
      <Tooltip multiline w={240} withArrow position="top" label={tip}>
        <button
          type="button"
          className={`${styles.hotSlot} ${empty ? styles.hotEmpty : ""} ${className ?? ""}`}
          aria-label={label}
          style={glow ? ({ "--glow": glow } as CSSProperties) : undefined}
          data-on={active || undefined}
          aria-pressed={onClick ? active : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onClick}
        >
          <Sprite grid={empty ? tint(grid, "#000000") : grid} scale={2} />
          {count && <span className={styles.hotCount}>{count}</span>}
          {children}
        </button>
      </Tooltip>
    </div>
  );
}
