import { ELEMENTAL, ENEMIES } from "@features/deepdelve/art/enemies";
import type { Game, Monster, Player } from "@features/deepdelve/engine/model";
import { CUBE_GENS, ELEMENTAL_KIND, KINDS, LOB_FIRST_MS } from "@features/deepdelve/engine/monsterKinds";

export function createPlayer(x: number, y: number, hp: number): Player {
  return {
    x,
    y,
    fromX: x,
    fromY: y,
    t: 0,
    dur: 0,
    face: 1,
    hp,
    nextSwing: 0,
    strikeUntil: 0,
    slowUntil: 0,
    chilledUntil: 0,
    burnUntil: 0,
    nextBurn: 0,
    poisonUntil: 0,
    nextPoison: 0,
    lastHurt: 0,
    hurtUntil: 0,
    hangUntil: 0,
    jumpAt: 0,
    jumpH: 0,
    jumpTop: 0,
    fell: 0,
    landAt: 0,
    nextDash: 0,
    dashUntil: 0,
    invulnUntil: 0,
    combo: 0,
    comboUntil: 0,
    nextSweat: 0,
    swingAt: -1e9,
    cleaving: false,
    heavyAt: -1e9,
    critStreak: 0,
    rootUntil: 0,
  };
}

export function createPetActor(pet: Game["pet"], x: number, y: number): Game["petActor"] {
  return pet ? { ...pet, px: x - 1, py: y, face: 1, nextAction: 0, hopUntil: 0 } : null;
}

export function place(g: Game, x: number) {
  g.impacts.length = 0;
  g.parts = g.parts.filter((part) => !part.pickup);
  g.player = createPlayer(x, g.liftY, g.player.hp);
  g.petActor = createPetActor(g.pet, x, g.liftY);
}

export function addMonster(g: Game, kind: number, x: number, y: number, gen = 0) {
  const spec = KINDS[kind];
  const cubelet = gen >= CUBE_GENS;
  const hpShare = cubelet ? 1 / 16 : 0.5 ** gen;
  const hp = Math.max(1, Math.round(g.info.monsterHp * spec.hp * hpShare));
  const m: Monster = {
    id: ++g.seq,
    def: kind === ELEMENTAL_KIND ? ELEMENTAL : ENEMIES[kind - 1],
    kind,
    x,
    y,
    fromX: x,
    fromY: y,
    t: 0,
    dur: 0,
    hp,
    maxHp: hp,
    dmg: cubelet ? 0 : Math.round(g.info.monsterDamage * spec.dmg * 0.5 ** gen),
    moveMs: spec.move * 0.75 ** gen,
    nextMove: g.now + 600,
    nextHit: 0,
    lungeUntil: 0,
    flashUntil: 0,
    stunUntil: 0,
    revived: false,
    petBlocked: false,
    leaving: 0,
    lost: 0,
    cell: y * g.W + x,
    slowUntil: 0,
    burnUntil: 0,
    nextBurn: 0,
    armorBrokenUntil: 0,
    tauntedUntil: 0,
    holyExposureMs: 0,
    necroticExposureMs: 0,
    windupUntil: 0,
    ward: spec.ward ?? 0,
    poise: gen ? 1 : spec.poise,
    gen,
    slamAt: 0,
    nextSlam: g.now + 2000,
    grappled: false,
    rare: false,
    awake: false,
    breathDir: 1,
    breathUntil: 0,
    throwAt: 0,
    nextThrow: g.now + LOB_FIRST_MS,
  };
  g.monsters.push(m);
  return m;
}
