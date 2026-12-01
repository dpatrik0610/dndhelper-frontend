import {
  ascend,
  descend,
  dig,
  dropOre,
  faint,
  getMiningState,
  mossSell,
  recallHome,
  reviveDelver,
  takePile,
  trade,
} from "@features/deepdelve/api/client";
import type { MiningState, OreCounts } from "@features/deepdelve/api/types";
import { play } from "@features/deepdelve/audio/sound";
import { goalResources, goalsFor, newlyAffordable } from "@features/deepdelve/domain/goals";
import { total } from "@features/deepdelve/domain/progression";
import type { Game } from "@features/deepdelve/engine/model";
import { revive } from "@features/deepdelve/engine/playerEffects";
import { feat, resetPending, takePending } from "@features/deepdelve/engine/journal";
import { loadTrip } from "@features/deepdelve/engine/session";
import { applyDigResult } from "@features/deepdelve/play/applyDigResult";
import { useDelveAchievements } from "@features/deepdelve/play/useDelveAchievements";
import type { MenuProps, TripReport } from "@features/deepdelve/ui/menu/types";
import { pushNote } from "@features/deepdelve/ui/notes";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

const TRADE_NOTES: Record<string, [string, string]> = {
  firebolt: ["You learned Firebolt", "F or right-click to cast it at the cursor."],
  fireball: ["You learned Fireball", "Hits for 5× damage and burns monsters within 2 tiles."],
  torch: ["A torch, a little damp", "T to plant it."],
  potion: ["Healing draught", "Q to drink it."],
  bomb: ["A blasting bomb", "B readies it, B again lights it at the cursor. Stand clear of the ring."],
  chart: ["Prospector's Chart", "Every treasure on this level is marked with an X."],
  oil: ["Lamp Oil", "Your lantern reaches 50% farther until you leave this level."],
  magmaCore: ["Magma Core", "Sent up to your stores at camp."],
};

type FallState = "choice" | "reviving" | "returning" | "retry";

export function useMiningTrip(
  { config, state, onState }: MenuProps,
  gameRef: RefObject<Game | null>,
  setPotions: (count: number) => void,
) {
  const trip = state.trip;
  const inflight = useRef<Promise<void> | null>(null);
  const leaving = useRef(false);
  const seenOres = useRef(new Set(Object.keys(state.mined)));

  const [satchel, setSatchel] = useState<OreCounts>(trip?.satchel ?? {});
  const [pile, setPile] = useState<OreCounts>(trip?.pile ?? {});
  const [pileOpen, setPileOpen] = useState(false);
  const pileSize = useRef(total(trip?.pile ?? {}));
  const notePile = useCallback((next: OreCounts) => {
    const n = total(next);
    if (n > pileSize.current) setPileOpen(true);
    pileSize.current = n;
    setPile(next);
  }, []);
  const [depth, setDepth] = useState(trip?.depth ?? 0);
  const [busy, setBusy] = useState(false);
  const [fall, setFall] = useState<FallState | null>(null);
  const downedRef = useRef(false);
  const [mossWares, setMossWares] = useState<Record<string, number> | null>(null);
  const [report, setReport] = useState<TripReport | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const { pendingUnlocks, ...achievements } = useDelveAchievements(config, state, stateRef, gameRef, leaving);

  useEffect(() => {
    setSatchel(trip?.satchel ?? {});
    setPile(trip?.pile ?? {});
    pileSize.current = total(trip?.pile ?? {});
    setPileOpen(false);
    setDepth(trip?.depth ?? 0);
    setMossWares(null);
    if (trip) setReport(null);
    else {
      downedRef.current = false;
      setFall(null);
    }
    leaving.current = false;
  }, [trip]);

  const resync = useCallback(async () => {
    const s = await getMiningState().catch(() => null);
    if (!s) return;
    const g = gameRef.current;
    if (s.trip && g && !g.camp) {
      loadTrip(g, s.trip, g.now);
      resetPending(g);
      g.torchStock = s.torchStock;
      g.holyTorchStock = s.holyTorchStock ?? 0;
      g.bombs = s.bombs ?? 0;
      g.greater = s.greaterPotions ?? 0;
      setSatchel(s.trip.satchel);
      notePile(s.trip.pile ?? {});
      setDepth(s.trip.depth);
      onState({ ...s, trip: stateRef.current.trip });
    } else onState(s);
  }, [gameRef, notePile, onState]);

  const flush = useCallback(async () => {
    if (inflight.current) return inflight.current;
    const g = gameRef.current;
    if (!g || g.camp) return;
    g.pending.unlocked.push(...pendingUnlocks.current.splice(0));
    const req = takePending(g);
    if (!req) return;
    const run = (async () => {
      try {
        const res = await dig(req);
        applyDigResult({
          config,
          g,
          req,
          res,
          before: stateRef.current,
          seenOres: seenOres.current,
          setSatchel,
          notePile,
          setDepth,
          onState,
        });
      } catch (e) {
        if ((e as { status?: number }).status !== 409)
          pushNote({ title: "The mine rumbles", text: "Couldn't save your last swings.", color: "#ff8a6a" });
        await resync();
        pendingUnlocks.current.push(...req.unlocked);
      } finally {
        inflight.current = null;
      }
    })();
    inflight.current = run;
    return run;
  }, [config, gameRef, notePile, onState, pendingUnlocks, resync]);

  const finish = useCallback(
    async (fainted: boolean, next = 0, recall = false) => {
      if (leaving.current) return;
      leaving.current = true;
      setBusy(true);
      if (fainted) setFall("returning");
      const g = gameRef.current;
      if (g && !fainted) {
        g.riding = true;
        play(recall ? "potion" : "lift");
      }
      try {
        await inflight.current;
        if (g && (!fainted || !g.feats.faint)) {
          feat(g, fainted ? "faint" : "trip");
          if (new Date().getHours() < 5) feat(g, "nightShift");
        }
        await flush();
        const before = stateRef.current;
        const s = await (fainted ? faint() : recall ? recallHome() : ascend());
        if (fainted) play("faint");
        const haul = Object.fromEntries(
          Object.entries(s.ores).map(([k, n]) => [k, n - (before.ores[k] ?? 0)] as const),
        );
        setReport({
          fainted,
          haul,
          fresh: Object.keys(s.mined).filter((k) => !before.mined[k]),
          ready: newlyAffordable(goalsFor(config, s), goalResources(before), goalResources(s)),
        });
        if (g) g.feats = {};
        onState(s);
        if (next) onState(await descend(next));
      } catch (e) {
        leaving.current = false;
        if (g) g.riding = false;
        if (fainted) setFall("retry");
        pushNote({ title: "The lift is stuck", text: (e as Error).message, color: "#ff8a6a" });
      } finally {
        setBusy(false);
      }
    },
    [config, flush, gameRef, onState],
  );

  const flushBeforeAction = async () => {
    await inflight.current;
    await flush();
  };

  const standUp = async (use: boolean) => {
    if (!downedRef.current) return;
    downedRef.current = false;
    const g = gameRef.current;
    if (!use || !g) return void finish(true);
    setFall("reviving");
    try {
      await flushBeforeAction();
      const s = await reviveDelver();
      revive(g);
      setFall(null);
      onState({ ...s, trip: stateRef.current.trip });
    } catch (e) {
      pushNote({ title: "The scroll crumbles", text: (e as Error).message, color: "#ff8a6a" });
      void finish(true);
    }
  };

  const rideTo = async (n: number) => {
    const g = gameRef.current;
    if (!g || leaving.current || n > config.depths.length) return;
    if (n > stateRef.current.deepestDepth) {
      pushNote({ title: `Depth ${n} is sealed`, text: "Break the seal above it first.", color: "#ff8a6a" });
      return;
    }
    if (!g.camp) return finish(false, n);
    leaving.current = true;
    setBusy(true);
    try {
      const s = await descend(n);
      play("lift");
      onState(s);
    } catch (e) {
      leaving.current = false;
      pushNote({ title: "The lift is stuck", text: (e as Error).message, color: "#ff8a6a" });
    } finally {
      setBusy(false);
    }
  };

  function updateTripState(next: MiningState) {
    onState({ ...next, trip: stateRef.current.trip });
  }

  function updateSatchel(next: OreCounts) {
    setSatchel(next);
    const g = gameRef.current;
    if (g) g.carried = total(next);
  }

  function replacePile(next: OreCounts) {
    pileSize.current = total(next);
    setPile(next);
  }

  const onTrade = async (item: string) => {
    await flushBeforeAction();
    const s = await trade(item);
    play("buy");
    const g = gameRef.current;
    if (g) {
      g.firebolt = s.firebolt;
      g.fireball = !!s.fireball;
      g.potions = s.potions;
      g.bombs = s.bombs ?? 0;
      g.greater = s.greaterPotions ?? 0;
      g.boons = new Set(s.trip?.boons ?? []);
      if (item === "torch") g.torchStock++;
    }
    setPotions(s.potions);
    setMossWares(s.trip?.wares ?? null);
    updateTripState(s);
    const [title, message] = TRADE_NOTES[item] ?? TRADE_NOTES.potion;
    pushNote({ title, text: message, color: "#ffd77a" });
  };

  const onTakePile = async (take: OreCounts) => {
    await flushBeforeAction();
    try {
      const s = await takePile(take);
      updateTripState(s);
      play("buy");
      const now = s.trip?.satchel ?? {};
      updateSatchel(now);
      replacePile(s.trip?.pile ?? {});
      setPileOpen(false);
    } catch (e) {
      pushNote({ title: "Can't take that", text: (e as Error).message, color: "#ff8a6a" });
    }
  };

  const onMossSell = async (key: string, amount: number) => {
    await flushBeforeAction();
    const s = await mossSell(key, amount);
    play("buy");
    const left = s.trip?.satchel ?? {};
    updateSatchel(left);
    updateTripState(s);
  };

  const onDrop = async (drop: OreCounts) => {
    await flushBeforeAction();
    let s: MiningState | null = null;
    try {
      for (const [key, n] of Object.entries(drop)) if (n > 0) s = await dropOre(key, n);
    } catch (e) {
      pushNote({ title: "Can't drop that", text: (e as Error).message, color: "#ff8a6a" });
      s = await getMiningState().catch(() => null);
    }
    if (!s?.trip) return;
    play("land");
    const left = s.trip.satchel;
    updateSatchel(left);
    replacePile(s.trip.pile ?? {});
  };

  const swap = async (work: () => Promise<MiningState>) => {
    try {
      onState(await work());
      play("buy");
    } catch (e) {
      pushNote({ title: "Can't swap that", text: (e as Error).message, color: "#ff8a6a" });
    }
  };

  const savePending = (g: Game, keepalive = false) => {
    if (g.camp || (keepalive && leaving.current)) return;
    if (keepalive) g.pending.unlocked.push(...pendingUnlocks.current.splice(0));
    const pending = takePending(g);
    if (pending && !leaving.current) void dig(pending, keepalive ? true : undefined).catch(() => undefined);
  };

  return {
    trip,
    stateRef,
    leaving,
    downedRef,
    satchel,
    pile,
    pileOpen,
    setPileOpen,
    depth,
    busy,
    fall,
    setFall,
    mossWares,
    report,
    setReport,
    achievements,
    flush,
    finish,
    standUp,
    rideTo,
    savePending,
    onTrade,
    onTakePile,
    onMossSell,
    onDrop,
    swap,
  };
}

export type MiningTripSession = ReturnType<typeof useMiningTrip>;
