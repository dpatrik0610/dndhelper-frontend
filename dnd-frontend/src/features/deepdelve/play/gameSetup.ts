import type { MiningConfig, MiningState, MiningTrip } from "@features/deepdelve/api/types";
import { PET_ART } from "@features/deepdelve/art/pets";
import { tiersOf } from "@features/deepdelve/domain/progression";
import { ARRIVAL } from "@features/deepdelve/domain/story";
import { say, sayOnce } from "@features/deepdelve/engine/feedback";
import { setBlessings } from "@features/deepdelve/engine/playerEffects";
import { createGame } from "@features/deepdelve/engine/session";
import { T } from "@features/deepdelve/engine/tiles";

export const DRINK_KEY = "deepdelve.drink";

export const petSetup = (config: MiningConfig, key: string | null) => {
  const i = key ? config.pets.findIndex((p) => p.key === key) : -1;
  return i >= 0 ? { art: PET_ART[i], key: config.pets[i].key } : null;
};

export function startGame(config: MiningConfig, s: MiningState, trip: MiningTrip | null, home: boolean) {
  const g = createGame(
    {
      W: config.mapW,
      H: config.mapH,
      liftX: config.liftX,
      liftY: config.liftY,
      oreHp: config.ores.map((o) => o.hardness),
      oreNames: config.ores.map((o) => o.name),
      hotOre: config.ores.findIndex((o) => o.key === "flametouchedIron"),
      shockOre: config.ores.findIndex((o) => o.key === "hizagkuur"),
      glowOre: config.ores.findIndex((o) => o.key === "byeshk"),
      crawlOre: config.ores.findIndex((o) => o.crawls),
      oreBombHits: config.ores.map((o) => o.bombHits ?? 1),
      oreColors: config.ores.map((o) => o.color),
      depths: config.depths,
      stats: s.stats,
      blessingClock: Date.now,
      tiers: tiersOf(s),
      pet: petSetup(config, s.pet),
      dragonFireballCooldownMs: Math.max(
        0,
        (s.dragonFireballReadyAt ? Date.parse(s.dragonFireballReadyAt) : 0) - Date.now(),
      ),
      starfallCooldownMs: Math.max(0, (s.starfallReadyAt ? Date.parse(s.starfallReadyAt) : 0) - Date.now()),
      forgeLevel: s.forgeLevel,
      houseLevel: s.houseLevel,
      firebolt: s.firebolt,
      fireball: !!s.fireball,
      potions: s.potions,
      bombs: s.bombs ?? 0,
      greater: s.greaterPotions ?? 0,
      drink: localStorage.getItem(DRINK_KEY) === "greater" ? "greater" : "potion",
      torchStock: s.torchStock,
      holyTorchStock: s.holyTorchStock ?? 0,
      overload: config.overload,
    },
    trip,
    performance.now(),
    home,
  );
  setBlessings(g, s.blessings);
  if (trip?.wyrm != null && g.pet?.key === "dragon") {
    say(g, (g.player.x + 0.5) * T, (g.player.y - 2) * T, "Moooom!", "#e8dcc0", 2400);
  }
  if (!trip && s.nodesBroken === 0) sayOnce(g, "arrival", ARRIVAL, "#e8dcc0");
  return g;
}
