import { COIN } from "@features/deepdelve/art/materials";
import { compact } from "@features/deepdelve/domain/progression";
import { Sprite } from "@features/deepdelve/ui/Sprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

export function Coins({ n, have }: { n: number; have?: number }) {
  return (
    <span className={`${styles.cost} ${have === undefined || have >= n ? styles.costOk : ""}`}>
      <Sprite grid={COIN} scale={1} />
      {compact(n)} coins
    </span>
  );
}
