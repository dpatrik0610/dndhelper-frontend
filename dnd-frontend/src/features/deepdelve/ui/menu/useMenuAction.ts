import type { MiningState } from "@features/deepdelve/api/types";
import { play, type Sfx } from "@features/deepdelve/audio/sound";
import { pushNote } from "@features/deepdelve/ui/notes";
import { useState } from "react";

export function useMenuAction(onState: (s: MiningState) => void) {
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<MiningState>, done?: (s: MiningState) => string, sfx?: Sfx) => {
    setBusy(true);
    try {
      const s = await action();
      const cue = sfx ?? (done ? "buy" : null);
      if (cue) play(cue);
      onState(s);
      if (done) pushNote({ text: done(s), color: "#ffd77a" });
    } catch (e) {
      pushNote({ title: "Not now", text: (e as Error).message, color: "#ff8a6a" });
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}
