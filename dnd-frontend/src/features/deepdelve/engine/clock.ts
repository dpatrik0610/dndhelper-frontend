import { eliteSet } from "@features/deepdelve/domain/progression";
import { stepCharges, stepFuses, stepRadiation, stepWard } from "@features/deepdelve/engine/charges";
import { PET_LIGHT, stepPet } from "@features/deepdelve/engine/companions";
import { drawPos } from "@features/deepdelve/engine/coordinates";
import { stepEmbers, stepMonsters } from "@features/deepdelve/engine/enemyTurns";
import { sayOnce, stepEffects } from "@features/deepdelve/engine/feedback";
import { inTorchlight, lightRadius, markSeen } from "@features/deepdelve/engine/lighting";
import { splashOf, stepVeinCrawls } from "@features/deepdelve/engine/mining";
import type { Aim, Game, Keys } from "@features/deepdelve/engine/model";
import { previewTarget, stepPlayer } from "@features/deepdelve/engine/movement";
import { distanceField } from "@features/deepdelve/engine/navigation";
import { stepBolts, stepLobs, stepSpits, stepStarfalls } from "@features/deepdelve/engine/projectiles";
import { SPAWN_GRACE_MS } from "@features/deepdelve/engine/session";
import { spawn } from "@features/deepdelve/engine/spawning";
import { nearMotherlode, T } from "@features/deepdelve/engine/tiles";
import { stepTraps } from "@features/deepdelve/engine/traps";

const AFK_MS = 60_000;

export function step(g: Game, dt: number, keys: Keys, aim: Aim) {
  g.now += dt;
  stepStarfalls(g);
  if (g.fainted || g.riding) return stepEffects(g, dt);
  if (!g.asleep && g.now - g.lastInput > AFK_MS) g.asleep = true;
  stepVeinCrawls(g);
  distanceField(g);
  stepPlayer(g, dt, keys, aim);
  const p2 = g.player;
  if (g.hover && !keys.left && !keys.right && p2.t >= p2.dur && Math.abs(g.hover.x - (p2.x + 0.5)) >= 0.3)
    p2.face = g.hover.x < p2.x + 0.5 ? -1 : 1;
  g.target = previewTarget(g, keys);
  g.splash = g.target >= 0 ? splashOf(g, g.target) : [];
  g.aimPoint = g.hover
    ? g.hover
    : g.target >= 0
      ? { x: (g.target % g.W) + 0.5, y: Math.floor(g.target / g.W) + 0.5 }
      : { x: p2.x + 0.5 + p2.face * 2, y: p2.y - 0.4 };
  const p = g.player;
  markSeen(g, p.x, p.y - 1, lightRadius(g));
  if (g.petActor && PET_LIGHT[g.petActor.key])
    markSeen(g, Math.round(g.petActor.px), Math.round(g.petActor.py), PET_LIGHT[g.petActor.key]);
  if (!g.camp && !g.asleep && g.now >= g.nextSpawn && g.now - g.startedAt > SPAWN_GRACE_MS) spawn(g);
  if (!g.camp && !eliteSet(g.stats.setBonus) && g.now - g.startedAt > 4000 && !inTorchlight(g, p.x, p.y - 1))
    sayOnce(
      g,
      "dark",
      "Dark out here. Wounds only mend in torchlight, and monsters stir faster (T plants a torch).",
      "#ffc98a",
    );
  stepBolts(g, dt);
  stepSpits(g, dt);
  stepLobs(g, dt);
  stepFuses(g);
  stepCharges(g);
  if (!g.camp) stepRadiation(g);
  stepWard(g);
  stepMonsters(g, dt);
  stepEmbers(g);
  stepTraps(g);
  stepPet(g, dt);
  if (nearMotherlode(g)) sayOnce(g, "hum", "The rock hums here. Something rich is close…", "#ffe9a8");
  if (g.asleep && g.now >= g.nextZ) {
    g.nextZ = g.now + 700;
    const pos = drawPos(p);
    g.zs.push({ x: pos.x * T + 11, y: (pos.y + 1) * T - 22, big: g.zs.length % 2 === 0, life: 1600 });
    const pet = g.petActor;
    if (pet && g.zs.length % 3 === 0)
      g.zs.push({ x: pet.px * T + 8, y: (pet.py + 1) * T - 14, big: false, life: 1100 });
  }
  stepEffects(g, dt);
}
