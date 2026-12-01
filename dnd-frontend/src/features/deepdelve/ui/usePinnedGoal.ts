import { useSyncExternalStore } from "react";

const PIN_KEY = "deepdelve-goal";

const listeners = new Set<() => void>();

let pinned: string | null = typeof localStorage === "undefined" ? null : localStorage.getItem(PIN_KEY);

export function setPinnedGoal(id: string | null) {
  pinned = id;
  if (id) localStorage.setItem(PIN_KEY, id);
  else localStorage.removeItem(PIN_KEY);
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const usePinnedGoal = () => useSyncExternalStore(subscribe, () => pinned);
