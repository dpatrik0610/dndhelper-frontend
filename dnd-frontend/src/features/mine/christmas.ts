import { useEffect, useState } from "react";
import type { MiningChristmasCalendar } from "@services/miningService";

const DAY_MS = 86_400_000;

export function christmasDay(calendar: MiningChristmasCalendar | undefined, now: number): number {
  if (!calendar) return 0;
  const day = Math.floor((now - calendar.startsAt) / DAY_MS) + 1;
  return day >= 1 && day <= calendar.gifts.length ? day : 0;
}

export function useChristmasDay(calendar: MiningChristmasCalendar | undefined) {
  const [day, setDay] = useState(() => christmasDay(calendar, calendar?.serverNow ?? 0));
  useEffect(() => {
    const received = performance.now();
    const update = () => setDay(christmasDay(calendar, (calendar?.serverNow ?? 0) + performance.now() - received));
    update();
    if (!calendar) return;
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [calendar]);
  return day;
}
