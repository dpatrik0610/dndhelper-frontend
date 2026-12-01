import { setPinnedGoal, usePinnedGoal } from "@features/deepdelve/ui/usePinnedGoal";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { IconPin, IconPinFilled } from "@tabler/icons-react";

export function PinButton({ id }: { id: string }) {
  const pinned = usePinnedGoal();
  const on = pinned === id;
  return (
    <button
      type="button"
      className={`${on ? "glass-btn-primary" : "glass-btn-secondary"} ${styles.actBtn}`}
      aria-pressed={on}
      onClick={() => setPinnedGoal(on ? null : id)}
    >
      {on ? <IconPinFilled size={14} /> : <IconPin size={14} />} {on ? "Tracking" : "Track"}
    </button>
  );
}
