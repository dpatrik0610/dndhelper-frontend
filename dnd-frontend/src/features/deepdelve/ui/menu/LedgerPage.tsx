import { FOREMAN, PAGES } from "@features/deepdelve/domain/story";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

export function LedgerPage({ n }: { n: number }) {
  return (
    <blockquote className={styles.ledgerPage}>
      <span className={styles.petMeta}>
        {FOREMAN} · page {n}
      </span>
      <p>{PAGES[n - 1]}</p>
    </blockquote>
  );
}
