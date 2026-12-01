import type { MiningChristmasCalendar, MiningConfig } from "@features/deepdelve/api/types";
import { DIAMOND } from "@features/deepdelve/art/materials";
import { YULETIDE_BLESSING } from "@features/deepdelve/domain/story";

const DAY_MS = 86_400_000;

export function christmasDay(calendar: MiningChristmasCalendar | undefined, now: number): number {
  if (!calendar) return 0;
  const day = Math.floor((now - calendar.startsAt) / DAY_MS) + 1;
  return day >= 1 && day <= calendar.gifts.length ? day : 0;
}

export function christmasGiftText(
  calendar: MiningChristmasCalendar,
  day: number,
  ores: readonly Pick<MiningConfig["ores"][number], "key" | "name">[],
) {
  const rewards = [`${calendar.gifts[day - 1].toLocaleString("en")} coins`];
  for (const [key, amount] of Object.entries(calendar.bonusGifts?.[day] ?? {})) {
    const name =
      key === DIAMOND ? (amount === 1 ? "diamond" : "diamonds") : (ores.find((ore) => ore.key === key)?.name ?? key);
    rewards.push(`${amount.toLocaleString("en")} ${name}`);
  }
  if (calendar.blessingDay === day) rewards.push(`six-hour ${YULETIDE_BLESSING.name}`);
  return rewards.join(", ");
}
