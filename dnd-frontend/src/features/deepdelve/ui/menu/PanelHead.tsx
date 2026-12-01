import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { IconX } from "@tabler/icons-react";

export function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className={styles.barHead}>
      <span className={styles.eyebrow}>{title}</span>
      <button
        type="button"
        className={`glass-btn-secondary ${styles.closeBtn}`}
        aria-label={`Close ${title}`}
        onClick={onClose}
      >
        <IconX size={14} />
      </button>
    </div>
  );
}
