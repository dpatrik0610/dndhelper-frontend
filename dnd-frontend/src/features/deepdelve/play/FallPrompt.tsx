import type { MiningTripSession } from "@features/deepdelve/play/useMiningTrip";
import { FallScreen } from "@features/deepdelve/ui/FallScreen";
import styles from "@features/deepdelve/ui/styles/Deepdelve.module.css";

export function FallPrompt({
  fall,
  finish,
  standUp,
  revives,
}: Pick<MiningTripSession, "fall" | "finish" | "standUp"> & { revives: number }) {
  if (!fall) return null;
  return (
    <FallScreen>
      {fall === "choice" && (
        <>
          <p>
            Read a Scroll of Second Breath to get back up at full health with your satchel intact. You carry {revives}.
          </p>
          <div className={styles.btnRow}>
            <button type="button" className={`glass-btn-primary ${styles.actBtn}`} onClick={() => void standUp(true)}>
              Read the scroll (R)
            </button>
            <button
              type="button"
              className={`glass-btn-secondary ${styles.actBtn}`}
              onClick={() => void standUp(false)}
            >
              Let go and faint (E)
            </button>
          </div>
        </>
      )}
      {fall === "reviving" && <p role="status">Reading the Scroll of Second Breath…</p>}
      {fall === "returning" && <p role="status">Returning to camp…</p>}
      {fall === "retry" && (
        <button type="button" className={`glass-btn-primary ${styles.actBtn}`} onClick={() => void finish(true)}>
          Retry returning to camp
        </button>
      )}
    </FallScreen>
  );
}
