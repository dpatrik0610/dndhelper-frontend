import { Modal } from "@mantine/core";
import { IconCheck, IconChristmasTree, IconGift, IconLock } from "@tabler/icons-react";
import { useState } from "react";
import { play } from "@features/mine/sound";
import { claimChristmasGift, getMiningState, type MiningChristmasCalendar, type MiningState } from "@services/miningService";
import styles from "./ChristmasCalendar.module.css";

export function ChristmasCalendar({
  opened,
  calendar,
  today,
  onState,
  onClose,
}: {
  opened: boolean;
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
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={580}
      overlayProps={{ backgroundOpacity: 0.76 }}
      closeButtonProps={{ "aria-label": "Close Christmas calendar" }}
      classNames={{ content: styles.calendar, header: styles.header, title: styles.title, close: styles.close, body: styles.body }}
      title={<><IconChristmasTree size={30} aria-hidden /> Christmas calendar</>}
    >
      <div className={styles.calendarInfo}>
        <p>December 1–25 <span>UTC</span></p>
        <p>{claimed.size} of {calendar.gifts.length} opened</p>
      </div>
      <progress className={styles.progress} value={claimed.size} max={calendar.gifts.length} aria-label="Calendar doors opened" />
      <p className={styles.instructions}>Open any unlocked door to collect its coin gift.</p>
      <div className={styles.doors} aria-busy={busy}>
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
              data-finale={day === calendar.gifts.length || undefined}
              disabled={busy || locked || opened}
              aria-current={day === today ? "date" : undefined}
              aria-label={`December ${day}, ${opened ? `opened, ${coins} coins` : locked ? "locked" : "open gift"}`}
              onClick={() => void claim(day)}
            >
              <span className={styles.date}>{day}</span>
              <Icon className={styles.doorIcon} size={20} aria-hidden />
              {opened && <span className={styles.coins}>{coins} coins</span>}
            </button>
          );
        })}
      </div>
      <p className={styles.message} role={message?.error ? "alert" : "status"}>
        {message?.text ?? "Missed doors stay open through December 25."}
      </p>
    </Modal>
  );
}
