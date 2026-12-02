import type { Trap } from "@features/deepdelve/engine/traps";

export type TrapPose = 0 | 1 | 2 | 3;

export const flickerPose = (now: number, interval: number): 2 | 3 =>
  Math.floor(now / interval) % 2 === 0 ? 2 : 3;

export function trapBasePose(trap: Trap, now: number): TrapPose | undefined {
  const age = now - trap.firedAt;
  switch (trap.key) {
    case "spikes":
      if (age < 160) return 2;
      if (age < 500) return 1;
      return trap.armedAt > now ? 3 : 0;
    case "tripwire":
      return trap.fireAt > now ? 1 : trap.sprung ? undefined : 0;
    case "bones":
      if (!trap.sprung) return 0;
      if (age < 140) return 1;
      return age < 420 ? 2 : undefined;
    case "rune":
      if (trap.fireAt > now) return trap.fireAt - now > 320 ? 1 : 2;
      return trap.sprung ? age < 550 ? 3 : undefined : 0;
    default:
      return 0;
  }
}
