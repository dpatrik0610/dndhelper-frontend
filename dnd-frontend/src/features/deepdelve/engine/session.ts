import type { MiningTrip } from "@features/deepdelve/api/types";
import { WYRM } from "@features/deepdelve/art/enemies";
import { addMonster, createPlayer, place } from "@features/deepdelve/engine/actors";
import { loadCamp } from "@features/deepdelve/engine/camp";
import { emptyPending, vitals } from "@features/deepdelve/engine/journal";
import { LIFT_LIGHT, markSeen, torchRange } from "@features/deepdelve/engine/lighting";
import type { Game, GameSetup } from "@features/deepdelve/engine/model";
import { WYRM_KIND } from "@features/deepdelve/engine/monsterKinds";
import { OPEN } from "@features/deepdelve/engine/tiles";
import { placeTraps } from "@features/deepdelve/engine/traps";

export const SPAWN_GRACE_MS = 12_000;

export function createGame(setup: GameSetup, trip: MiningTrip | null, now: number, home = false): Game {
  const g: Game = {
    ...setup,
    camp: !trip,
    depth: 1,
    info: setup.depths[0],
    map: new Uint8Array(),
    ladders: new Set(),
    torches: new Set(),
    holyTorches: new Set(),
    seen: new Uint8Array(),
    dist: new Int16Array(),
    player: createPlayer(setup.liftX, setup.liftY, setup.stats.maxHp),
    petActor: null,
    nextSpawn: Infinity,
    startedAt: now,
    carried: 0,
    motherlode: -1,
    richFound: false,
    dmg: new Map(),
    oreBlasts: new Map(),
    crawledVeins: new Set(),
    veinCrawls: new Map(),
    monsters: [],
    parts: [],
    impacts: [],
    texts: [],
    notes: [],
    zs: [],
    nextZ: 0,
    pending: emptyPending(),
    feats: {},
    bolts: [],
    fallingMeteors: [],
    nextBolt: 0,
    nextDragonFireball: now + (setup.dragonFireballCooldownMs ?? 0),
    nextStarfall: now + (setup.starfallCooldownMs ?? 0),
    nextPotion: 0,
    trader: -1,
    boons: new Set(),
    traps: [],
    dimUntil: 0,
    embers: new Map(),
    bombArmed: false,
    fuses: [],
    charges: [],
    nextRad: 0,
    nextWard: 0,
    spits: [],
    lobs: [],
    grab: null,
    sfx: [],
    shakeUntil: 0,
    shakeMag: 0,
    asleep: false,
    lastInput: now,
    now,
    fainted: false,
    riding: false,
    sent: { hp: -1, pos: -1 },
    warned: new Set(),
    seq: 0,
    found: 0,
    hover: null,
    target: -1,
    splash: [],
    aimPoint: { x: 0, y: 0 },
  };
  if (trip) loadTrip(g, trip, now);
  else loadCamp(g, now, home);
  return g;
}

export function loadTrip(g: Game, trip: MiningTrip, now: number) {
  g.camp = false;
  g.depth = trip.depth;
  g.info = g.depths[trip.depth - 1];
  g.W = trip.w ?? g.W;
  g.H = trip.map.length / g.W;
  g.map = Uint8Array.from(trip.map, (ch) => ch.charCodeAt(0));
  g.ladders = new Set(trip.ladders);
  g.holyTorches = new Set(trip.holyTorches ?? []);
  g.torches = new Set([...trip.torches, ...g.holyTorches]);
  g.seen = new Uint8Array(g.W * g.H);
  g.dist = new Int16Array(g.W * g.H);
  g.dmg.clear();
  g.oreBlasts = new Map(Object.entries(trip.oreBlasts ?? {}).map(([i, hits]) => [Number(i), hits]));
  g.crawledVeins = new Set(trip.crawledVeins);
  g.veinCrawls.clear();
  g.carried = Object.values(trip.satchel).reduce((a, b) => a + b, 0);
  g.monsters = [];
  g.bolts = [];
  g.trader = trip.trader ?? -1;
  g.boons = new Set(trip.boons ?? []);
  g.traps = placeTraps(g, trip.map);
  g.dimUntil = 0;
  g.embers = new Map();
  g.fuses = [];
  g.charges = [];
  g.bombArmed = false;
  g.spits = [];
  g.lobs = [];
  g.grab = null;
  g.motherlode = trip.motherlode ?? -1;
  if (trip.wyrm != null) {
    const w = addMonster(g, WYRM_KIND, trip.wyrm % g.W, Math.floor(trip.wyrm / g.W));
    w.def = WYRM;
    w.cell = trip.wyrm;
  }
  g.richFound = false;
  g.startedAt = now;
  g.nextSpawn = now + SPAWN_GRACE_MS;
  g.warned.clear();
  place(g, g.liftX);
  const p = g.player;
  if (trip.pos != null && g.map[trip.pos] === OPEN) {
    p.x = p.fromX = trip.pos % g.W;
    p.y = p.fromY = Math.floor(trip.pos / g.W);
  }
  if (trip.hp != null) p.hp = Math.min(g.stats.maxHp, trip.hp);
  if (p.hp <= 0) g.fainted = true;
  g.sent = vitals(g);
  for (const i of g.torches) markSeen(g, i % g.W, Math.floor(i / g.W), torchRange(g, i));
  markSeen(g, g.liftX + 1, g.liftY - 1, LIFT_LIGHT);
}
