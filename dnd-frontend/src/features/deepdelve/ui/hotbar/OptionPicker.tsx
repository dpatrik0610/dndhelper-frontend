import type { Grid } from "@features/deepdelve/art/pixel";
import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";
import { MaterialSprite } from "@features/deepdelve/ui/MaterialSprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import type { ReactNode } from "react";

type OptionId = string | number | null;

interface HotbarOption<Id extends OptionId> {
  id: Id;
  grid: Grid;
  art?: RasterSprite;
  name: string;
  title?: string;
  count?: number;
  empty?: boolean;
}

interface OptionPickerProps<Id extends OptionId> {
  label: string;
  options: readonly HotbarOption<Id>[];
  selected: Id;
  disabled?: boolean;
  onSelect: (id: Id) => void;
  keepFocus?: boolean;
  labelButtons?: boolean;
  children?: ReactNode;
}

export function OptionPicker<Id extends OptionId>({
  label,
  options,
  selected,
  disabled,
  onSelect,
  keepFocus,
  labelButtons,
  children,
}: OptionPickerProps<Id>) {
  return (
    <div className={styles.hotPicker}>
      <span className={styles.hotPickLabel}>{label}</span>
      {options.map(({ id, grid, art, name, title = name, count, empty }) => (
        <button
          key={id ?? "none"}
          type="button"
          className={empty ? `${styles.hotSlot} ${styles.hotEmpty}` : styles.hotSlot}
          data-on={selected === id || undefined}
          aria-pressed={selected === id}
          aria-label={labelButtons ? title : undefined}
          title={title}
          disabled={disabled}
          onMouseDown={keepFocus ? (event) => event.preventDefault() : undefined}
          onClick={() => onSelect(id)}
        >
          <MaterialSprite art={art ?? grid} scale={2} label={labelButtons ? undefined : name} />
          {count !== undefined && <span className={styles.hotCount}>{count}</span>}
        </button>
      ))}
      {children}
    </div>
  );
}
