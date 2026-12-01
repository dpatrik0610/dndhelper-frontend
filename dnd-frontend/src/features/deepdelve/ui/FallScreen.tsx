import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";
import { type ReactNode, useEffect, useId, useRef } from "react";

export function FallScreen({ children }: { children: ReactNode }) {
  const title = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), []);

  return (
    <section className={styles.fallScreen} aria-labelledby={title}>
      <div className={styles.fallContent}>
        <h2 id={title} ref={heading} tabIndex={-1} className={styles.fallTitle}>
          You fell in the depths
        </h2>
        {children}
      </div>
    </section>
  );
}
