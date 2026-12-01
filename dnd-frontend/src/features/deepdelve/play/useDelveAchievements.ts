import { recordFeats } from "@features/deepdelve/api/client";
import type { MiningConfig, MiningState } from "@features/deepdelve/api/types";
import { play } from "@features/deepdelve/audio/sound";
import { achievementsFor, unlockedNow } from "@features/deepdelve/domain/achievements";
import type { Game } from "@features/deepdelve/engine/model";
import { pushNote } from "@features/deepdelve/ui/notes";
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";

const MAX_TOASTS = 3;

export function useDelveAchievements(
  config: MiningConfig,
  state: MiningState,
  stateRef: RefObject<MiningState>,
  gameRef: RefObject<Game | null>,
  leaving: RefObject<boolean>,
) {
  const achievements = useMemo(() => achievementsFor(config), [config]);
  const [unlocked, setUnlocked] = useState<ReadonlySet<string>>(() => new Set(state.achievements));
  const unlockedRef = useRef(unlocked);
  const pendingUnlocks = useRef<string[]>([]);
  const savingCampUnlocks = useRef(false);
  const readAch = useCallback(
    () => ({ config, state: stateRef.current, feats: stateRef.current.feats }),
    [config, stateRef],
  );

  useEffect(() => {
    const next = new Set([...unlockedRef.current, ...state.achievements]);
    if (next.size === unlockedRef.current.size) return;
    unlockedRef.current = next;
    setUnlocked(next);
  }, [state.achievements]);

  useEffect(() => {
    const id = setInterval(() => {
      const g = gameRef.current;
      if (!g || leaving.current) return;
      const fresh = unlockedNow(achievements, readAch(), unlockedRef.current);
      if (fresh.length) {
        const ids = fresh.map((a) => a.id);
        unlockedRef.current = new Set([...unlockedRef.current, ...ids]);
        setUnlocked(unlockedRef.current);
        pendingUnlocks.current.push(...ids);
        play("achievement");
        for (const a of fresh.slice(0, MAX_TOASTS))
          pushNote({ icon: a.icon, title: a.name, text: "Achievement unlocked", color: "#f5c542" });
        if (fresh.length > MAX_TOASTS)
          pushNote({
            icon: "🏆",
            title: `and ${fresh.length - MAX_TOASTS} more`,
            text: "Achievements unlocked",
            color: "#f5c542",
          });
      }
      if (g.camp && pendingUnlocks.current.length && !savingCampUnlocks.current) {
        const ids = pendingUnlocks.current.splice(0);
        savingCampUnlocks.current = true;
        void recordFeats({ unlocked: ids })
          .catch(() => pendingUnlocks.current.push(...ids))
          .finally(() => {
            savingCampUnlocks.current = false;
          });
      }
    }, 700);
    return () => clearInterval(id);
  }, [achievements, gameRef, leaving, readAch]);

  return { achievements, readAch, unlocked, pendingUnlocks };
}
