import { COIN } from "@features/deepdelve/art/materials";
import { Sprite } from "@features/deepdelve/ui/Sprite";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

export function Purse({ coins }: { coins: number }) {
  return (
    <span className={styles.purse}>
      <Sprite grid={COIN} scale={2} label="Coin pouch" />
      <b className={styles.pixel}>{coins.toLocaleString("en")}</b>
      <span className={styles.dim}>coins</span>
    </span>
  );
}
