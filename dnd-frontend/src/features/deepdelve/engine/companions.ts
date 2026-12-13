import { MIMIC_STUN_MS, MOSS_GUARDIAN_KEY } from "@features/deepdelve/art/pets";
import {
  damageMonster,
  SWORD_CLEAVE_REACH,
  SWORD_CLEAVE_SHARE,
  SWORD_SWING_MS,
} from "@features/deepdelve/engine/combat";
import { drawPos } from "@features/deepdelve/engine/coordinates";
import { burst, impact, say } from "@features/deepdelve/engine/feedback";
import type { Game, Monster, PetActor } from "@features/deepdelve/engine/model";
import { DUERGAR_KIND, exposedWormPart, liveMonsters } from "@features/deepdelve/engine/monsterKinds";
import { sees } from "@features/deepdelve/engine/navigation";
import { T } from "@features/deepdelve/engine/tiles";

export const PET_LIGHT: Record<string, number> = { moth: 3.5, wisp: 5, fox: 10 };
export const PET_HOP_MS = 160;

function castMossWard(g: Game, pet: PetActor) {
  const { player: p, stats, now } = g;
  if (g.camp || g.asleep || g.fainted || now < pet.nextAction || p.hp > stats.maxHp * 0.85) return;

  pet.nextAction = now + 8000;
  pet.wardUntil = now + 4000;
  pet.hopUntil = now + 400;
  const x = (p.x + 0.5) * T;
  const color = "#8ff0b2";
  say(g, x, (p.y - 1.5) * T, "Moss Ward", color);
  burst(g, x, (p.y - 0.5) * T, color, 12);

  if (now < p.poisonUntil) return;
  const heal = Math.min(stats.maxHp - p.hp, Math.round(stats.maxHp * 0.15));
  p.hp += heal;
  say(g, x, (p.y - 1.5) * T, `+${heal}`, color, 900);
  impact(g, x, (p.y + 1) * T - 1, "heal", 18, color);
  g.sfx.push("potion");
}

export function stepPet(g: Game, dt: number) {
  const pet = g.petActor;
  if (!pet) return;
  const p = g.player;
  const pos = drawPos(p);
  const fly = !!pet.art.fly && !g.asleep;
  const guardian = pet.key === MOSS_GUARDIAN_KEY;
  const foes = guardian ? [] : liveMonsters(g);
  const visible = (m: Monster) =>
    m.wormBody ? exposedWormPart(g, drawPos(m)) : m.kind !== DUERGAR_KIND || Math.abs(m.x - p.x) <= 2;
  const foe = foes
    .filter(
      (m) =>
        Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 4 &&
        visible(m) &&
        (!pet.art.cleave || sees(g, p.x + 0.5, p.y + 0.5, m.x + 0.5, m.y + 0.5)),
    )
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  const tx = foe && !g.asleep ? foe.x + (foe.x <= p.x ? -0.8 : 0.8) : pos.x - p.face * 0.9;
  const ty = foe && !g.asleep ? foe.y - (fly ? 0.6 : 0) : pos.y - (fly ? 1.2 : 0);
  const k = Math.min(1, (dt / 1000) * 7);
  const dx = tx - pet.px;
  pet.px += dx * k;
  pet.py += (ty - pet.py) * k;
  if (Math.abs(dx) > 0.05) pet.face = dx < 0 ? -1 : 1;
  if (foe) pet.face = foe.x < pet.px ? -1 : 1;
  if (guardian) return castMossWard(g, pet);
  if (!foe || g.asleep || g.now < pet.nextAction || Math.abs(pet.px - foe.x) > 1.3 || Math.abs(pet.py - foe.y) > 1.6)
    return;
  pet.nextAction = g.now + 1000;
  pet.hopUntil = g.now + (pet.art.cleave ? SWORD_SWING_MS : PET_HOP_MS);
  const dmg = pet.art.attackDamage ?? Math.round(3 * 2.4 ** (pet.art.tier - 1));
  const name = pet.art.name;
  if (pet.key === "dragon") {
    burst(g, (pet.px + 0.5 + pet.face * 0.6) * T, (pet.py + 0.4) * T, "#ff8a2a", 10, 1.6);
    for (const m of liveMonsters(g)) {
      const ahead = (m.x - pet.px) * pet.face;
      if (ahead < 0 || ahead > 3 || Math.abs(m.y - pet.py) > 1) continue;
      m.armorBrokenUntil = g.now + 4000;
      m.tauntedUntil = g.now + 2500;
      m.burnUntil = g.now + 3000;
      m.nextBurn = g.now + 600;
      burst(g, (m.x + 0.5) * T, (m.y + 0.5) * T, "#ff8a2a", 8, 1.8);
      damageMonster(g, m, dmg * 2, false, name, "fire");
    }
    return;
  }
  if (pet.key === "fox") {
    burst(g, (foe.x + 0.5) * T, foe.y * T, "#fff3b0", 12, 2.4);
    impact(g, (foe.x + 0.5) * T, foe.y * T, "stardust", 44, "#b6a4ff");
    for (const m of foes) {
      if (m === foe || (m.x - foe.x) ** 2 + (m.y - foe.y) ** 2 > 3 ** 2) continue;
      damageMonster(g, m, Math.round(dmg * 1.5), false, name, "holy");
    }
  }
  if (pet.key === "toad") foe.stunUntil = g.now + 800;
  if (pet.key === "mimic") {
    pet.lickTarget = drawPos(foe);
    foe.stunUntil = Math.max(foe.stunUntil, g.now + MIMIC_STUN_MS);
  }
  damageMonster(g, foe, dmg, false, name);
  if (pet.art.cleave) {
    impact(g, (foe.x + 0.5) * T, (foe.y + 0.5) * T, "strike", 20, "#a9ddff");
    const distance = (m: Monster) => (m.x - foe.x) ** 2 + (m.y - foe.y) ** 2;
    const swept = foes
      .filter(
        (m) =>
          m !== foe &&
          visible(m) &&
          distance(m) <= SWORD_CLEAVE_REACH ** 2 &&
          sees(g, foe.x + 0.5, foe.y + 0.5, m.x + 0.5, m.y + 0.5),
      )
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, 2);
    for (const m of swept) damageMonster(g, m, Math.round(dmg * SWORD_CLEAVE_SHARE), false, name);
  }
}
