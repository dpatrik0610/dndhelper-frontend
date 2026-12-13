import { eliteSet } from "@features/deepdelve/domain/progression";
import { knockback } from "@features/deepdelve/engine/coordinates";
import { burst, impact, say, sayOnce, shake } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import type { Blessing, EffectKey, Game, Keys, Monster } from "@features/deepdelve/engine/model";
import { GRAB_BITE_MS, GRAB_MS, GRAB_NEED } from "@features/deepdelve/engine/monsterKinds";
import { T } from "@features/deepdelve/engine/tiles";

export const LOW_HP = 0.3;

export const GREATER_HEAL = 1;

export const BLESSING_KEYS = ["shield", "regen", "glow", "christmas"] as const;

export const SHIELD_CUT = 0.3;

export const WARD_SET = 6;

export const BLESSED_REGEN = 0.02;

export const GLOW_BOOST = 1.5;

export const mossWardLeft = (g: Game) => (g.camp || g.fainted ? 0 : (g.petActor?.wardUntil ?? 0) - g.now);

export function effects(g: Game): { key: EffectKey; left: number }[] {
  const p = g.player;
  const now = blessingNow(g);
  const blessings = BLESSING_KEYS.map((key) => ({ key, left: (g.blessings?.[key] ?? 0) - now }));
  const hazards: [EffectKey, number][] = g.camp
    ? []
    : [
        ["poison", p.poisonUntil],
        ["burn", p.burnUntil],
        ["slow", g.now < p.chilledUntil ? 0 : p.slowUntil],
        ["chill", p.chilledUntil],
        ["grab", g.grab?.until ?? 0],
        ["root", p.rootUntil],
        ["dim", g.dimUntil],
      ];
  return [
    ...blessings,
    ...hazards.map(([key, until]) => ({ key, left: until - g.now })),
    { key: "mossWard" as const, left: mossWardLeft(g) },
  ].filter(
    ({ left }) => left > 0,
  );
}

const blessingNow = (g: Game) => g.blessingClock?.() ?? g.now;

export const blessed = (g: Game, b: Blessing) => blessingNow(g) < (g.blessings?.[b] ?? 0);

export const setBlessings = (g: Game, left: Partial<Record<Blessing, number>> | undefined) => {
  const now = blessingNow(g);
  g.blessings = Object.fromEntries(Object.entries(left ?? {}).map(([k, ms]) => [k, now + (ms ?? 0)]));
};

export function noteInput(g: Game) {
  g.lastInput = g.now;
  if (g.asleep) {
    g.asleep = false;
    g.nextSpawn = Math.max(g.nextSpawn, g.now + 6000);
  }
}

export const warded = (g: Game) => !g.camp && g.stats.setBonus === WARD_SET;

export function revive(g: Game) {
  const p = g.player;
  g.fainted = false;
  p.hp = g.stats.maxHp;
  p.invulnUntil = g.now + 2500;
  p.poisonUntil = p.burnUntil = p.slowUntil = p.chilledUntil = p.rootUntil = 0;
  g.grab = null;
  feat(g, "revive");
  shake(g, 3, 220);
  burst(g, (p.x + 0.5) * T, (p.y - 0.5) * T, "#ffe066", 24, 2.4);
  burst(g, (p.x + 0.5) * T, (p.y - 0.5) * T, "#ffffff", 12, 1.6);
  impact(g, (p.x + 0.5) * T, (p.y + 1) * T - 1, "forge", 25, "#ffe066");
  say(g, (p.x + 0.5) * T, (p.y - 2.5) * T, "Revived!", "#ffe066", 1400);
  g.sfx.push("potion");
}

export function drinkPotion(g: Game) {
  const p = g.player;
  const greater = g.drink === "greater" ? (g.greater ?? 0) > 0 : g.potions <= 0;
  const have = greater ? (g.greater ?? 0) : g.potions;
  if (g.camp || have <= 0 || g.now < g.nextPotion || p.hp >= g.stats.maxHp) return false;
  if (greater) {
    g.greater = have - 1;
    g.pending.drankGreater++;
    feat(g, "greaterDrink");
  } else {
    g.potions--;
    g.pending.drank++;
  }
  g.nextPotion = g.now + 1000;
  const heal = Math.round(g.stats.maxHp * (greater ? GREATER_HEAL : 0.6));
  p.hp = Math.min(g.stats.maxHp, p.hp + heal);
  g.sfx.push("potion");
  feat(g, "potion");
  say(g, (p.x + 0.5) * T, (p.y - 1.5) * T, `+${heal}`, "#7ee08a", 900);
  burst(g, (p.x + 0.5) * T, p.y * T, greater ? "#ff9ad5" : "#ff6a8a", greater ? 18 : 10, greater ? 2 : 1.4);
  impact(g, (p.x + 0.5) * T, (p.y + 1) * T - 1, "heal", greater ? 22 : 14);
  return true;
}

export function ignitePlayer(g: Game, duration: number) {
  if (eliteSet(g.stats.setBonus)) return false;
  g.player.burnUntil = Math.max(g.player.burnUntil, g.now + duration);
  return true;
}

export function hurt(g: Game, amount: number, color = "#ff5a4a", element?: "fire" | "cold") {
  const p = g.player;
  if (g.now < p.invulnUntil) {
    say(g, (p.x + 0.5) * T, (p.y - 1.5) * T, "Dodged!", "#9fe6ff", 600);
    feat(g, "dodge");
    if (p.hp < g.stats.maxHp * LOW_HP) feat(g, "notToday");
    return;
  }
  const resisted = element !== undefined && eliteSet(g.stats.setBonus);
  const dmg = Math.max(
    1,
    Math.round(
      amount *
        (g.pet?.key === "owlbear" ? 0.7 : g.pet?.key === "fox" ? 0.8 : 1) *
        (1 - g.stats.armor) *
        (blessed(g, "shield") ? 1 - SHIELD_CUT : 1) *
        (mossWardLeft(g) > 0 ? 0.5 : 1) *
        (resisted ? 0.5 : 1),
    ),
  );
  p.hp -= dmg;
  p.lastHurt = g.now;
  p.hurtUntil = g.now + 160;
  g.sfx.push("hurt");
  shake(g, 2, 140);
  burst(g, (p.x + 0.5) * T, (p.y - 0.5) * T, color, 6, 1.6);
  say(g, (p.x + 0.5) * T, (p.y - 1.5) * T, `-${dmg}`, color, 800);
  if (p.hp <= 0) {
    p.hp = 0;
    g.fainted = true;
  }
}

export function startGrab(g: Game, m: Monster) {
  m.grappled = true;
  g.grab = {
    m,
    until: g.now + GRAB_MS,
    got: 0,
    next: -1,
    nextBite: g.now + GRAB_BITE_MS,
    left: false,
    right: false,
  };
  m.windupUntil = 0;
  const p = g.player;
  say(g, (p.x + 0.5) * T, (p.y - 3) * T, "GRABBED!", "#ff6a5a", 1200);
  sayOnce(g, "grab", "The mimic has you! Press A, D, A, D... as fast as you can to break free.", "#ff6a5a");
  shake(g, 3, 200);
  g.sfx.push("mimic");
}

function endGrab(g: Game, free: boolean) {
  const grab = g.grab;
  if (!grab) return;
  g.grab = null;
  const p = g.player;
  const m = grab.m;
  p.invulnUntil = Math.max(p.invulnUntil, g.now + 600);
  m.nextHit = g.now + 1200;
  if (!free) {
    say(g, (p.x + 0.5) * T, (p.y - 3) * T, "Spat out!", "#c9a04a", 900);
    return;
  }
  m.stunUntil = Math.max(m.stunUntil, g.now + 900);
  knockback(g, m, 1);
  burst(g, (p.x + 0.5) * T, (p.y - 0.5) * T, "#ffe066", 12, 2);
  say(g, (p.x + 0.5) * T, (p.y - 3) * T, "Broke free!", "#ffe066", 1000);
  g.sfx.push("smash");
  feat(g, "mimicEscape");
}

export function stepGrab(g: Game, keys: Keys) {
  const grab = g.grab;
  if (!grab) return false;
  const m = grab.m;
  if (m.hp <= 0 || m.leaving || g.fainted) {
    g.grab = null;
    return false;
  }
  if (g.now >= grab.until) {
    endGrab(g, false);
    return true;
  }
  const pressed = keys.left && !grab.left ? -1 : keys.right && !grab.right ? 1 : 0;
  grab.left = keys.left;
  grab.right = keys.right;
  if (pressed && pressed === grab.next) {
    grab.got++;
    grab.next = grab.next === -1 ? 1 : -1;
    g.player.face = pressed;
    shake(g, 1, 60);
    if (grab.got >= GRAB_NEED) {
      endGrab(g, true);
      return true;
    }
  }
  if (g.now >= grab.nextBite) {
    grab.nextBite = g.now + GRAB_BITE_MS;
    hurt(g, Math.max(1, m.dmg * 0.3));
    m.lungeUntil = g.now + 160;
  }
  return true;
}

export const FROST_COLOR = "#9fe6ff";
