import type { MiningChristmasCalendar } from "@features/deepdelve/api/types";
import { christmasDay } from "@features/deepdelve/domain/christmas";
import { useEffect, useState } from "react";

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
