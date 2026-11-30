import { IconCheck, IconGift, IconLock } from "@tabler/icons-react";
import { useState } from "react";
import { PanelHead } from "@features/mine/CampMenus";
import { play } from "@features/mine/sound";
import { claimChristmasGift, getMiningState, type MiningChristmasCalendar, type MiningState } from "@services/miningService";
import styles from "./ChristmasCalendar.module.css";
import mineStyles from "./Mine.module.css";

export function ChristmasCalendar({
  calendar,
  today,
  onState,
  onClose,
}: {
  calendar: MiningChristmasCalendar;
  today: number;
  onState: (state: MiningState) => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const claimed = new Set(calendar.claimed);

  const claim = async (day: number) => {
    if (busy || day > today || claimed.has(day)) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const state = await claimChristmasGift(day);
      onState(state);
      play("chest");
      setMessage({ text: `Opened December ${day}. Your gift is ${calendar.gifts[day - 1]} coins.` });
    } catch (error) {
      if ((error as { status?: number }).status === 409) {
        const latest = await getMiningState().catch(() => undefined);
        if (latest) {
          onState(latest);
          if (latest.christmas?.claimed.includes(day)) {
            setMessage({ text: `December ${day} is already open.` });
            return;
          }
        }
      }
      setMessage({ text: error instanceof Error ? error.message : "The door couldn't open. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${mineStyles.hudPanel} ${styles.calendar}`} aria-label="Christmas calendar" aria-busy={busy}>
      <PanelHead title="Christmas calendar" onClose={onClose} />
      <div className={styles.calendarInfo}>
        <span>Dec 1–25 UTC</span>
        <span>{claimed.size}/{calendar.gifts.length} opened</span>
      </div>
      <p className={styles.instructions}>Open any unlocked door to collect its coin gift.</p>
      <div className={styles.doors}>
        {calendar.gifts.map((coins, i) => {
          const day = i + 1;
          const opened = claimed.has(day);
          const locked = day > today;
          const Icon = opened ? IconCheck : locked ? IconLock : IconGift;
          return (
            <button
              key={day}
              type="button"
              className={styles.door}
              data-state={opened ? "opened" : locked ? "locked" : "ready"}
              data-today={day === today || undefined}
              disabled={busy || locked || opened}
              aria-label={`December ${day}, ${opened ? `opened, ${coins} coins` : locked ? "locked" : "open gift"}`}
              onClick={() => void claim(day)}
            >
              <span>{day}</span>
              <Icon size={16} aria-hidden />
            </button>
          );
        })}
      </div>
      {message && <p className={styles.message} role={message.error ? "alert" : "status"}>{message.text}</p>}
    </section>
  );
}
