import { RARE } from "@features/deepdelve/art/enemies";
import { addMonster } from "@features/deepdelve/engine/actors";
import { burst, say, sayOnce, tell } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import { inTorchlight, lightRadius, torchRange } from "@features/deepdelve/engine/lighting";
import type { Game, Monster } from "@features/deepdelve/engine/model";
import {
  CARDINAL_STEPS,
  DUERGAR_KIND,
  ELEMENTAL_KIND,
  ELEMENTAL_SHARE,
  hasLivingWyrm,
  isUndeadDuergar,
  KINDS,
  liveMonsters,
  MAGMA_WORM_LENGTH,
  MIMIC_KIND,
  RARE_CHANCE,
  SALAMANDER_KIND,
  wormCanEnter,
} from "@features/deepdelve/engine/monsterKinds";
import { FLIERS, supported } from "@features/deepdelve/engine/navigation";
import { swing } from "@features/deepdelve/engine/playerMotion";
import { BEDROCK, isOpen, OPEN, rand, T } from "@features/deepdelve/engine/tiles";

export function wakeMimic(g: Game, x: number, y: number) {
  if (hasLivingWyrm(g))
    return void sayOnce(g, "wyrmChest", "This chest won't open while the Ashen Wyrm lives.", "#ffb347");
  swing(g);
  g.map[y * g.W + x] = OPEN;
  const m = addMonster(g, MIMIC_KIND, x, y);
  m.nextMove = g.now + 900;
  m.nextHit = g.now + 900;
  const cx = (x + 0.5) * T;
  const cy = y * T;
  burst(g, cx, cy + 8, "#c9a04a", 18, 2.6);
  tell(g, "It's a mimic!", "#ff6a5a");
  g.sfx.push("mimic");
  feat(g, "mimicWake");
  if (!g.firebolt) sayOnce(g, "nofire", "Your pick just bounces off. Only fire hurts it. Run!", "#ff8a6a");
}

export const unlit = (g: Game, x: number, y: number) => {
  const p = g.player;
  const lit = lightRadius(g) + 1.5;
  if ((x - p.x) ** 2 + (y - p.y) ** 2 <= lit * lit) return false;
  if (Math.abs(x - g.liftX) <= 5 && Math.abs(y - g.liftY) <= 4) return false;
  for (const t of g.torches)
    if (((t % g.W) - x) ** 2 + (Math.floor(t / g.W) - y) ** 2 < (torchRange(g, t) + 1.5) ** 2) return false;
  return true;
};

export function spawn(g: Game, alarm = false) {
  const p = g.player;
  const cap = 2 + Math.floor(g.depth / 3) + (alarm ? 2 : 0);
  const dark = inTorchlight(g, p.x, p.y - 1) ? 1 : 0.55;
  g.nextSpawn = g.now + Math.max(10_000, 26_000 - g.depth * 1500) * (0.7 + rand() * 0.6) * dark;
  const active = liveMonsters(g);
  if (hasLivingWyrm(g) || active.length >= cap) return;
  const base = g.depth > 1 && rand() < 0.3 ? g.depth - 1 : g.depth;
  const kind = base === SALAMANDER_KIND && rand() < ELEMENTAL_SHARE ? ELEMENTAL_KIND : base;
  if (kind === DUERGAR_KIND && active.some(isUndeadDuergar)) return;
  const spec = KINDS[kind];
  const cells: number[] = [];
  for (let i = 0; i < g.dist.length; i++) {
    const x = i % g.W;
    const y = Math.floor(i / g.W);
    if (!unlit(g, x, y)) continue;
    if (spec.tunnel) {
      if (g.map[i] !== BEDROCK && Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) === 8) cells.push(i);
      continue;
    }
    if (g.dist[i] < 7 || g.dist[i] > 22) continue;
    if (kind === 3 ? isOpen(g, x, y - 1) : !FLIERS.has(kind) && !supported(g, x, y)) continue;
    cells.push(i);
  }
  if (!cells.length) return;
  const at = cells[Math.floor(rand() * cells.length)];
  const x = at % g.W;
  const lead = rarify(g, addMonster(g, kind, x, Math.floor(at / g.W)));
  if (!isUndeadDuergar(lead)) {
    const pack = (rand() < 0.2 + g.depth * 0.04 ? 1 : 0) + (g.depth >= 5 && rand() < 0.15 ? 1 : 0);
    const near = cells
      .filter((i) => i !== at && Math.abs((i % g.W) - x) + Math.abs(Math.floor(i / g.W) - Math.floor(at / g.W)) <= 4)
      .sort(() => rand() - 0.5);
    for (const i of near.slice(0, Math.min(pack, cap - active.length - 1))) {
      const ally = addMonster(g, kind, i % g.W, Math.floor(i / g.W));
      if (kind !== DUERGAR_KIND) rarify(g, ally);
    }
  }
  const pet = g.petActor;
  if (pet?.key === "bat")
    say(g, (pet.px + 0.5) * T, (pet.py - 1) * T, x < p.x ? "← Squeak!" : "Squeak! →", "#d07a8c", 1600);
}

export function rarify(g: Game, m: Monster, force = false) {
  const def = RARE[m.kind];
  if (!def || m.rare || (!force && rand() >= RARE_CHANCE)) return m;
  if (m.kind === DUERGAR_KIND && g.monsters.some((o) => o !== m && o.kind === DUERGAR_KIND && !o.leaving && o.hp > 0))
    return m;
  if (m.kind === SALAMANDER_KIND) {
    const tails = CARDINAL_STEPS.map(([dx, dy]) =>
      Array.from({ length: MAGMA_WORM_LENGTH - 1 }, (_, i) => {
        const x = m.x - dx * (i + 1);
        const y = m.y - dy * (i + 1);
        return { x, y, fromX: x, fromY: y, t: 0, dur: 0 };
      }),
    ).filter((tail) => tail.every(({ x, y }) => wormCanEnter(g, x, y)));
    if (!tails.length) return m;
    m.wormBody = tails[Math.floor(rand() * tails.length)];
    m.dmg = 0;
  }
  m.rare = true;
  m.def = def;
  let hp = Math.round(m.maxHp * 1.4);
  if (isUndeadDuergar(m)) {
    hp *= 3;
    m.ward = 0;
  }
  m.hp = m.maxHp = hp;
  burst(g, (m.x + 0.5) * T, m.y * T + 8, m.kind === 3 ? "#9ae05a" : "#c86aff", 10, 1.6);
  return m;
}
