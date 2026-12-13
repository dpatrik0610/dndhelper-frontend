import type { DigRequest, DigResult, MiningConfig, MiningState, OreCounts } from "@features/deepdelve/api/types";
import { DIAMOND, MAGMA_CORE, MATERIALS } from "@features/deepdelve/art/materials";
import { play } from "@features/deepdelve/audio/sound";
import { mergeFeats } from "@features/deepdelve/domain/achievements";
import { withSatchel } from "@features/deepdelve/domain/goals";
import { lapsed, newlyDone } from "@features/deepdelve/domain/jobs";
import { compact, total } from "@features/deepdelve/domain/progression";
import { showLoot } from "@features/deepdelve/engine/feedback";
import type { Game } from "@features/deepdelve/engine/model";
import { loadTrip } from "@features/deepdelve/engine/session";
import { resetPending } from "@features/deepdelve/engine/journal";
import { pushNote } from "@features/deepdelve/ui/notes";

interface DigUpdate {
  config: MiningConfig;
  g: Game;
  req: DigRequest;
  res: DigResult;
  before: MiningState;
  seenOres: Set<string>;
  setSatchel: (ores: OreCounts) => void;
  notePile: (ores: OreCounts) => void;
  setDepth: (depth: number) => void;
  onState: (state: MiningState) => void;
}

export function applyDigResult({
  config,
  g,
  req,
  res,
  before,
  seenOres,
  setSatchel,
  notePile,
  setDepth,
  onState,
}: DigUpdate) {
  const next = { ...before, deepestDepth: res.deepestDepth };
  if (res.feats) next.feats = res.feats;
  else if (req.feats && Object.keys(req.feats).length) next.feats = mergeFeats(before.feats, req.feats);
  setSatchel(res.satchel);
  g.carried = total(res.satchel);
  if (res.pile) notePile(res.pile);
  for (const key of Object.keys(res.drops)) {
    if (seenOres.has(key)) continue;
    seenOres.add(key);
    play("discover");
    const ore = config.ores.find((o) => o.key === key);
    if (ore)
      pushNote({
        title: "New ore discovered",
        text: `${ore.name}: ${ore.lore}`,
        color: "#ffd77a",
      });
  }
  if (res.cores) {
    next.ores = { ...next.ores, [MAGMA_CORE]: (next.ores[MAGMA_CORE] ?? 0) + res.cores };
    play("jackpot");
    pushNote({
      title: res.cores > 1 ? `${res.cores} Magma Cores` : "Magma Core",
      text: MATERIALS[MAGMA_CORE].lore,
      color: "#ffb347",
    });
  }
  if (res.diamonds) {
    const n = res.diamonds;
    next.ores = { ...next.ores, [DIAMOND]: (next.ores[DIAMOND] ?? 0) + n };
    next.mined = { ...next.mined, [DIAMOND]: (next.mined[DIAMOND] ?? 0) + n };
    pushNote({
      title: n > 1 ? `${n} diamonds!` : "A diamond!",
      text: `It's safe in your stores already. Hesk pays ${compact(next.prices[DIAMOND] ?? 0)} coins apiece, or keep it for your collection.`,
      color: "#c4f4ff",
    });
  }
  if (res.wyrmCoins) {
    next.coins += res.wyrmCoins;
    next.wyrmKills = res.wyrmKills ?? (before.wyrmKills ?? 0) + 1;
    if (res.bag) next.ores = { ...next.ores, bagOfHolding: 1 };
    play("jackpot");
    pushNote({
      title: "The Ashen Wyrm is slain!",
      text: `Its hoard is yours: ${compact(res.wyrmCoins)} coins, banked already.${res.bag ? ` You found a Bag of Holding too. ${MATERIALS.bagOfHolding.lore}` : ""}`,
      color: "#ffb347",
    });
  }
  if (!res.trip || res.trip.depth === g.depth)
    for (const find of res.loot ?? [])
      showLoot(
        g,
        find.i,
        Object.entries(find.ores)
          .map(([key, n]) => ({ index: config.ores.findIndex((o) => o.key === key), n }))
          .filter((o) => o.index >= 0 && o.n > 0),
      );
  if (res.quests) {
    const finished = newlyDone(before.quests, res.quests, withSatchel(next.ores, res.satchel));
    for (const q of lapsed(before.quests, res.quests))
      pushNote({
        title: `Time's up: ${q.title}`,
        text: "Captain Morg gave the job to someone else.",
        color: "#ff8a6a",
      });
    next.quests = res.quests;
    for (const q of finished) {
      play("jackpot");
      pushNote({
        title: `Job done: ${q.title}`,
        text: "Bank your haul and hand it in to Captain Morg at the docks.",
        color: "#9fe09a",
      });
    }
  }
  if (
    res.quests ||
    res.cores ||
    res.diamonds ||
    res.wyrmCoins ||
    next.deepestDepth !== before.deepestDepth ||
    next.feats !== before.feats
  )
    onState(next);
  if (res.trip) {
    const broke = res.trip.depth !== g.depth;
    loadTrip(g, res.trip, g.now);
    resetPending(g);
    g.torchStock = res.torchStock ?? g.torchStock;
    g.holyTorchStock = res.holyTorchStock ?? g.holyTorchStock;
    g.bombs = res.bombs ?? g.bombs;
    if (res.dragonFireballReadyAt)
      g.nextDragonFireball = g.now + Math.max(0, Date.parse(res.dragonFireballReadyAt) - Date.now());
    if (res.starfallReadyAt) g.nextStarfall = g.now + Math.max(0, Date.parse(res.starfallReadyAt) - Date.now());
    setDepth(res.trip.depth);
    if (broke)
      pushNote({
        title: `You broke through to depth ${res.trip.depth}`,
        text: `${config.depths[res.trip.depth - 1].name}. The lift reaches down here now.`,
        color: "#ffd77a",
      });
  }
}
