// Self-check: bunx esbuild src/features/mine/mine.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import type { DepthInfo, MiningStats } from "@services/miningService";
import { FORGE_H, FORGE_LEVELS, FORGE_W, forgeSprite } from "./art/forge";
import { alloyIcon } from "./art/materials";
import { PET_ART, petSprite } from "./art/pets";
import { ENEMIES, ORE_ART, oreTile, stoneTile } from "./art/world";
import {
  castBolt,
  CAMP,
  createGame,
  drinkPotion,
  type Game,
  type Keys,
  GRAB_MS,
  hardCap,
  playerPos,
  effects,
  bombKey,
  BOMB_SELF_DMG,
  occupies,
  DUERGAR_KIND,
  SALAMANDER_KIND,
  SKELETON_KIND,
  WYRM_KIND,
  CUBE_KIND,
  XORN_KIND,
  ELEMENTAL_KIND,
  revive,
  setBlessings,
  SHIELD_CUT,
  SHOCK_FUSE_MS,
  GEODE,
  isGeode,
  WARD_SET,
  GLOW_BOOST,
  isZombie,
  rarify,
  ROT_RANGE,
  GRAB_NEED,
  MIMIC,
  MIMIC_KIND,
  minSwings,
  ORE0,
  OPEN,
  inTorchlight,
  lightRadius,
  placeTorch,
  placeTraps,
  addMonster,
  burden,
  strikable,
  showLoot,
  TORCH_LIGHT,
  torchlightAt,
  torchRestLeft,
  stationAt,
  STONE,
  T,
  step,
  takePending,
  loadTrip,
} from "./engine";
import { boltHit, canAfford, characterSheet, discounted, fillUpTo, hpColor, renownBreakdown, statRows } from "./mine";
import { pickSwing } from "./render";
import { dreamsFor, engraving, PAGES, SEALS, wickLines } from "./story";

assert.equal(hpColor(1), "rgb(90,200,80)");
assert.equal(hpColor(0), "rgb(224,64,48)");
assert.equal(hpColor(2 / 3), "rgb(240,210,60)");
assert.equal(hpColor(1 / 3), "rgb(240,140,40)");
assert.ok(canAfford({ copper: 3 }, { copper: 3 }) && !canAfford({ copper: 1 }, {}) && !canAfford(null, { copper: 9 }));
assert.deepEqual(discounted({ tin: 45, copper: 90 }, 0.2), { tin: 36, copper: 72 });

const W = 12;
const rows = [
  "############",
  "#......0000#",
  "#......0000#",
  "#000000A000#",
  "#0000000000#",
  "#0000000000#",
  "#0000000000#",
  "############",
];
const stats: MiningStats = {
  power: 3,
  swingMs: 650,
  light: 2.2,
  maxHp: 20,
  critZone: 0.12,
  critMult: 1,
  luck: 0,
  yield: 1,
  capacity: 60,
  maxDepth: 1,
  reach: 1,
  wide: false,
  vein: false,
  cleave: false,
  oreSight: 0,
  setBonus: 0,
  armor: 0,
  chainCrit: false,
  dashMult: 1,
  dashTiles: 2,
  dashMs: 1200,
};
const depth: DepthInfo = {
  number: 1,
  name: "Shallow Seams",
  stoneHp: 5,
  sealHp: 40,
  monsterHp: 12,
  monsterDamage: 3,
  killLoot: 3,
};
const none: Keys = { left: false, right: false, up: false, down: false, jump: false, attack: false };
const tiers = { pickaxe: 0, gauntlets: 0, helm: 0, charm: 0, satchel: 0 };

const newGame = (pet: number, map = rows, liftY = 2) =>
  createGame(
    {
      W,
      H: map.length,
      liftX: 3,
      liftY,
      oreHp: [10],
      oreNames: ["Copper"],
      hotOre: -1,
      oreColors: ["#c8743a"],
      depths: [depth],
      stats,
      tiers,
      forgeLevel: 1,
      houseLevel: 1,
      firebolt: false,
      potions: 0,
      torchStock: 2,
      holyTorchStock: 0,
      overload: 1.5,
      pet:
        pet >= 0
          ? {
              art: PET_ART[pet],
              key: ["bat", "moth", "toad", "ferret", "beetle", "owlbear", "blinkdog", "mimic", "wisp", "dragon"][pet],
            }
          : null,
    },
    { depth: 1, map: map.join(""), ladders: [], torches: [], satchel: {} },
    0,
  );
let minY = 99;
const run = (g: Game, ms: number, keys: Partial<Keys> = {}, aim: { x: number; y: number } | null = null) => {
  for (let t = 0; t < ms; t += 1000 / 60) {
    step(g, 1000 / 60, { ...none, ...keys }, aim);
    minY = Math.min(minY, g.player.y);
  }
};
const at = (x: number, y: number) => y * W + x;

{
  const tree = newGame(-1);
  tree.player.x = CAMP.christmas;
  assert.equal(stationAt(tree, true), null, "the Christmas tree is not an underground station");
  tree.camp = true;
  assert.equal(stationAt(tree), null, "the Christmas tree is unavailable outside the event");
  assert.equal(stationAt(tree, true), "christmas", "the calendar can be opened at the tree during the event");
  tree.player.x = CAMP.christmas + 3;
  assert.equal(stationAt(tree, true), null, "the tree interaction requires proximity");
}

let g = newGame(-1);
run(g, 4000, { right: true });
assert.equal(g.player.x, 7, "walked to the wall, then tunnelled into it");

const walker = newGame(-1);
const startX = walker.player.x;
run(walker, 1200, {}, { x: 6.5, y: 2.5 });
assert.equal(walker.player.x, startX, "holding the mouse only swings, it never walks");
assert.equal(walker.player.face, 1);
run(walker, 300, {}, { x: 2.5, y: 2.5 });
assert.equal(walker.player.face, -1, "the dwarf turns toward the cursor");
assert.equal(takePending(walker), null, "swinging at thin air breaks nothing");
const p = takePending(g);
assert.ok(p && p.breaks.length >= 2, "both blocks of the tunnel face were dug");
for (const b of p.breaks) {
  const hp = rows.join("")[b.i] === "A" ? 10 : 5;
  assert.ok((b.s - b.c) * 3 + b.c * 6 >= hp && b.c <= b.s, "every break carries enough swings for the server");
}

{
  const breakOre = (ore: number, full = false) => {
    const game = newGame(-1);
    const cell = at(4, 2);
    game.map[cell] = ORE0 + ore;
    game.oreHp[ore] = 1;
    game.oreNames[ore] = ORE_ART[ore].name;
    game.oreColors[ore] = ORE_ART[ore].color;
    if (full) game.carried = hardCap(game);
    step(game, 16, none, { x: 4.5, y: 2.5 });
    assert.equal(game.map[cell], OPEN);
    return game;
  };

  const copper = breakOre(0);
  const platinum = breakOre(7);
  const chips = copper.parts.filter((q) => q.pickup);
  assert.ok(chips.some((q) => q.color === ORE_ART[0].color), "copper chips use their ore color");
  assert.ok(platinum.parts.some((q) => q.pickup && q.color === ORE_ART[7].color), "platinum chips use their ore color");
  assert.ok(breakOre(0, true).parts.every((q) => !q.pickup), "a full satchel only shows debris");
  const chip = chips[0];
  run(copper, chip.life - 35, { left: true });
  const pos = playerPos(copper);
  assert.ok(pos.x < 3 && chip.life > 0 && Math.hypot(chip.x - (pos.x + 0.5) * T, chip.y - pos.y * T) < 6,
    "the chip closes in on the player after they move");
  run(copper, 200);
  assert.ok(copper.parts.every((q) => !q.pickup), "the chips disappear on arrival");
}

const reload = newGame(-1);
const saved = { depth: 1, map: rows.join(""), ladders: [], torches: [], satchel: {} };
loadTrip(reload, { ...saved, hp: 7, pos: at(5, 2) }, 0);
assert.deepEqual([reload.player.x, reload.player.y, reload.player.hp], [5, 2, 7], "a reload puts you back where you were, as hurt as you were");
assert.equal(takePending(reload), null, "nothing to save right after a restore");
reload.player.hp = 5;
assert.deepEqual([takePending(reload)?.hp, takePending(reload)], [5, null], "a hit is saved once");
loadTrip(reload, { ...saved, hp: 99, pos: at(0, 0) }, 0);
assert.deepEqual([reload.player.x, reload.player.y, reload.player.hp], [3, 2, 20], "a saved spot inside rock falls back to the lift, hp caps at max");
loadTrip(reload, { ...saved, hp: 0 }, 0);
assert.ok(reload.fainted, "a reload at zero hp still faints");

g = newGame(-1);
run(g, 3000, { down: true });
assert.ok(g.player.y > 2, "digging down drops you a block");
assert.equal(g.map[at(3, 3)], OPEN);

g = newGame(-1);
g.map[at(3, 3)] = OPEN;
g.map[at(3, 4)] = OPEN;
g.player.y = 4;
g.player.fromY = 4;
run(g, 2000, { up: true });
assert.equal(g.player.y, 2, "climbing up places ladders under you");
assert.ok(g.ladders.has(at(3, 4)) && g.ladders.has(at(3, 3)));
run(g, 500);
assert.equal(g.player.y, 2, "ladders hold you up");

g = newGame(0);
g.monsters.push({
  id: 1,
  def: ENEMIES[0],
  kind: 1,
  x: 5,
  y: 2,
  fromX: 5,
  fromY: 2,
  t: 0,
  dur: 0,
  hp: 12,
  maxHp: 12,
  dmg: 0,
  moveMs: 99999,
  nextMove: 1e9,
  nextHit: 1e9,
  lungeUntil: 0,
  flashUntil: 0,
  stunUntil: 0,
  revived: false,
  petBlocked: false,
  leaving: 0,
  lost: 0,
});
g.nextSpawn = 1e12;
run(g, 1000);
assert.equal(g.monsters[0].hp, 9, "the Cave Bat deals three damage on its first hit");
run(g, 30000);
assert.equal(g.monsters.length, 1, "a tier-1 pet never takes the last blow at depth 1");
assert.equal(g.monsters[0].hp, 1);
run(g, 2000, { right: true });
assert.equal(g.monsters.length, 0, "your pickaxe finishes it");
assert.equal(takePending(g)?.kills, 1);

{
  const hall = newGame(4, ["############", "#..........#", "#..........#", "############"]);
  hall.depth = 5;
  hall.ladders.add(at(4, 1));
  const primary = addMonster(hall, 1, 4, 2);
  const adjacent = addMonster(hall, 1, 5, 2);
  const above = addMonster(hall, 1, 4, 1);
  const extra = addMonster(hall, 1, 6, 2);
  for (const m of hall.monsters) {
    m.hp = m.maxHp = 200;
    m.nextMove = m.nextHit = 1e12;
  }
  above.hp = 30;
  assert.equal(hall.petActor?.art.name, "Dancing Sword", "existing Beetle ownership equips the sword");
  assert.ok(hall.petActor?.art.fly);
  assert.ok(petSprite(PET_ART[4]).every((row) => row.length === 16 && !row.includes("#ff00ff")), "the sword sprite uses the full pet grid and palette");
  run(hall, 600);
  assert.equal(primary.hp, 80, "the sword's main hit deals 120 damage");
  assert.equal(adjacent.hp, 128, "a nearby enemy takes 60% of the main hit");
  assert.equal(above.hp, 1, "the secondary hit follows the existing pet finishing rule");
  assert.equal(extra.hp, 200, "one sweep hits at most two additional enemies");
  assert.equal(hall.pending.kills, 0);
}

{
  const hall = newGame(4, ["############", "#..........#", "#....0.....#", "############"]);
  hall.ladders.add(at(4, 1));
  const primary = addMonster(hall, 1, 4, 2);
  const warded = addMonster(hall, DUERGAR_KIND, 4, 1);
  const behindWall = addMonster(hall, 1, 6, 2);
  for (const m of hall.monsters) {
    m.hp = m.maxHp = 200;
    m.nextMove = m.nextHit = 1e12;
  }
  run(hall, 600);
  assert.equal(primary.hp, 80, "a visible target still takes the main hit");
  assert.equal(warded.hp, 200, "the blade doesn't cut through a duergar ward");
  assert.equal(warded.ward, 2);
  assert.equal(behindWall.hp, 200, "rock blocks the cleave");
  hall.monsters = [behindWall];
  run(hall, 1400);
  assert.equal(behindWall.hp, 200, "rock also blocks the sword from targeting an isolated enemy");
}

{
  const game = newGame(2);
  const xorn = addMonster(game, XORN_KIND, 5, 2);
  xorn.hp = 16;
  xorn.nextMove = xorn.nextHit = 1e12;
  run(game, 1000);
  assert.ok(xorn.hp > 1 && xorn.hp < 16, "stone hide reduces the Rock Toad's hit before the finishing-blow check");
}

const ledge = [
  "############",
  "#..........#",
  "#..........#",
  "#..........#",
  "#......0000#",
  "#0000000000#",
  "#0000000000#",
  "############",
];
g = newGame(-1, ledge, 4);
minY = 99;
run(g, 1500, { right: true });
assert.equal(minY, 4, "walking into a ledge never lifts you up");
g = newGame(-1, ledge, 4);
run(g, 2500, { right: true, jump: true });
assert.ok(g.player.x >= 8 && g.player.y <= 3, "space + D hops up onto the ledge");
assert.equal(g.pending.breaks.length, 0, "hopping digs nothing");

g = newGame(-1);
run(g, 1500, {}, { x: 2.5, y: 2.5 });
assert.equal(g.player.face, -1, "clicking turns you toward the cursor");
run(g, 3000, {}, { x: 3.5, y: 3.5 });
assert.equal(g.map[at(3, 3)], OPEN, "holding the mouse below you digs down");
g = newGame(-1);
g.player.x = 6;
g.player.fromX = 6;
run(g, 50);
assert.equal(g.target, at(7, 1), "the highlight marks the head-high block in front");
g.hover = { x: 6.5, y: 3.5 };
run(g, 50);
assert.equal(g.target, at(6, 3), "hovering the block below moves the highlight there");
g.hover = null;
run(g, 3000, { attack: true });
assert.equal(g.map[at(7, 1)], OPEN, "enter swings at the block you face");

g = newGame(-1);
g.nextSpawn = 1e12;
run(g, 61_000);
assert.ok(g.asleep, "a minute without input and he naps");

const foe = (gm: Game, kind: number, x: number, y: number) => {
  gm.monsters.push({
    ...structuredClone({ ...g.monsters[0], def: undefined }),
    def: ENEMIES[kind - 1],
    id: kind * 100 + x,
    kind,
    x,
    y,
    fromX: x,
    fromY: y,
    t: 0,
    dur: 0,
    hp: 50,
    maxHp: 50,
    dmg: 1,
    moveMs: 200,
    nextMove: 0,
    nextHit: 0,
    leaving: 0,
    lost: 0,
  });
  gm.nextSpawn = 1e12;
  return gm.monsters[gm.monsters.length - 1];
};
const reachedYou = (gm: Game, m: { x: number; y: number }) =>
  Math.abs(m.x - gm.player.x) <= 1 && (m.y === gm.player.y || m.y === gm.player.y - 1);

{
  const gr = newGame(-1);
  gr.monsters = [];
  const chest = foe(gr, MIMIC_KIND, gr.player.x + 1, gr.player.y);
  for (let t = 0; t < 4000 && !gr.grab; t += 1000 / 60) step(gr, 1000 / 60, none, null);
  assert.ok(gr.grab?.m === chest, "a mimic grapples you when it bites");
  assert.ok(effects(gr).some((effect) => effect.key === "grab" && effect.left > 0), "the HUD can show time left to escape");
  const x0 = gr.player.x;
  run(gr, 300, { left: true });
  assert.equal(gr.player.x, x0, "you can't walk away while grappled");
  run(gr, 50);
  for (let i = 0; i < 4; i++) {
    run(gr, 50, { left: true });
    run(gr, 50);
  }
  assert.equal(gr.grab?.got, 1, "only the A, D, A, D order counts");
  for (let i = 0; i < GRAB_NEED; i++) {
    run(gr, 40, i % 2 ? { left: true } : { right: true });
    run(gr, 40);
  }
  assert.equal(gr.grab, null, "mashing A, D breaks you free");
  assert.ok(!effects(gr).some((effect) => effect.key === "grab"), "the grab indicator clears when you escape");
  assert.ok(gr.now < chest.stunUntil && chest.grappled, "and staggers the mimic");
  run(gr, 6000);
  assert.equal(gr.grab, null, "a mimic only grapples you once");

  const late = newGame(-1);
  late.monsters = [];
  foe(late, MIMIC_KIND, late.player.x + 1, late.player.y);
  for (let t = 0; t < 4000 && !late.grab; t += 1000 / 60) step(late, 1000 / 60, none, null);
  const hp = late.player.hp;
  run(late, GRAB_MS + 100);
  assert.ok(late.grab === null && late.player.hp < hp, "a slow escape costs health, then it spits you out");
}

{
  const ven = newGame(-1);
  ven.monsters = [];
  const spider = rarify(ven, foe(ven, 3, ven.player.x + 1, ven.player.y), true);
  assert.equal(spider.def.name, "Venom Spider", "a rare spider is a venom spider");
  for (let t = 0; t < 4000 && ven.now >= ven.player.poisonUntil; t += 1000 / 60) step(ven, 1000 / 60, none, null);
  assert.ok(ven.now < ven.player.poisonUntil, "its bite poisons you");
  ven.monsters = [];
  const hp = ven.player.hp;
  run(ven, 2000);
  assert.ok(ven.player.hp < hp, "poison keeps hurting after the bite");

  const zom = newGame(-1, ["############", "#..........#", "#..........#", "############"]);
  zom.monsters = [];
  const z = rarify(zom, foe(zom, 4, zom.player.x + ROT_RANGE, zom.player.y), true);
  z.moveMs = 1e9;
  z.nextMove = 1e12;
  const full = zom.player.hp;
  run(zom, 3000);
  assert.ok(isZombie(z) && zom.player.hp < full, "a zombie's necrotic burst reaches you from two tiles away");
}

let gm = newGame(-1);
gm.monsters = [];
const rat = foe(gm, 1, 6, 1);
run(gm, 2500);
assert.ok(reachedYou(gm, rat) && rat.y === 2, "a rat drops to the floor and walks up to you");
assert.ok(gm.player.hp < gm.stats.maxHp, "and bites");

const shaft = [
  "############",
  "#..........#",
  "#..........#",
  "#000000000.#",
  "#000000000.#",
  "#000000000.#",
  "############",
];
gm = newGame(-1, shaft);
gm.monsters = [];
const stuck = foe(gm, 1, 10, 5);
run(gm, 4000);
assert.equal(stuck.y, 5, "a walker can't climb a sheer shaft");
run(gm, 9000);
assert.equal(gm.monsters.length, 0, "a monster with no way to you wanders off instead of hogging the spawn cap");

gm = newGame(-1, shaft);
gm.monsters = [];
const mephit = foe(gm, 5, 10, 5);
run(gm, 4000);
assert.ok(reachedYou(gm, mephit), "a flier comes up the shaft");
const vault = newGame(-1, ["############", "#...*......#", "#..........#", "#0000000000#", "############"]);
vault.monsters = [];
run(vault, 8000, {}, { x: 4.5, y: 1.5 });
assert.equal(vault.found, 1, "breaking a ledger block hands you that depth's page");
assert.equal(vault.map[W + 4], OPEN);
assert.equal(PAGES.length, 10);
assert.equal(SEALS.length, 9);
assert.equal(engraving(10), engraving(11), "below the last seal the floor just hums");
const camp = { deepestDepth: 1, pages: [] as number[], foxRevealed: false };
assert.ok(wickLines(camp as never).length >= 3);
assert.ok(
  wickLines({ ...camp, deepestDepth: 10, pages: PAGES.map((_, i) => i + 1) } as never).some((l) => l.includes("bell")),
);
const den = ["############", "#..........#", "#...&.....$#", "#0000000000#", "############"];
const lair = newGame(-1, den);
lair.monsters = [];
lair.nextSpawn = 1e12;
run(lair, 700, {}, { x: 4.5, y: 2.5 });
const mimic = lair.monsters.find((m) => m.kind === MIMIC_KIND);
assert.ok(mimic && lair.map[2 * W + 4] === OPEN, "hitting a mimic chest wakes it up");
run(lair, 3000, {}, { x: 4.5, y: 2.5 });
assert.equal(mimic.hp, mimic.maxHp, "a pickaxe only staggers a mimic");
assert.equal(castBolt(lair, { x: 4.5, y: 2.5 }), false, "no firebolt until you learn it");
lair.firebolt = true;
lair.stats = { ...stats, critZone: 0 };
assert.ok(castBolt(lair, { x: 4.5, y: 2.5 }));
run(lair, 300);
assert.equal(mimic.hp, mimic.maxHp - stats.power * 3, "fire burns it for 3x pick damage");
assert.equal(castBolt(lair, { x: 4.5, y: 2.5 }), false, "the bolt has a cooldown");
mimic.hp = 1;
lair.nextBolt = 0;
castBolt(lair, { x: mimic.x + 0.5, y: mimic.y + 0.5 });
run(lair, 300);
assert.deepEqual(lair.pending.mimics, [2 * W + 4], "a slain mimic is reported for its loot");
assert.equal(lair.pending.kills, 0);

for (const setBonus of [0, 9, 10]) {
  const fb = newGame(-1, ["############", "#..........#", "#..........#", "############"]);
  fb.monsters = [];
  fb.firebolt = true;
  fb.fireball = true;
  fb.stats = { ...stats, critZone: 0, setBonus };
  const hit = [foe(fb, 1, 6, 2), foe(fb, 1, 7, 2), foe(fb, 1, 10, 2)];
  for (const m of hit) {
    m.hp = m.maxHp = 1e6;
    m.nextMove = m.nextHit = 1e12;
  }
  castBolt(fb, { x: 6.5, y: 2.5 });
  assert.equal(fb.bolts[0].cosmic, setBonus === 10, "only the Starmetal set casts a blue Fireball");
  run(fb, 500);
  assert.equal(hit[0].hp, 1e6 - stats.power * 5, "a fireball hits for 5x pick damage");
  assert.equal(hit[1].hp, 1e6 - stats.power * 5, "and bursts on its neighbours");
  assert.equal(hit[2].hp, 1e6, "but not on monsters out of range");
  assert.ok(fb.impacts.some((fx) => fx.style === (setBonus === 10 ? "singularity" : "blast")), "the cosmic blast changes the impact visual");
  assert.equal(boltHit({ ...stats, setBonus: 7 }), Math.round(stats.power * 3 * 1.5), "the fire set stokes the bolt");
  assert.equal(boltHit(stats, false, true), Math.round(stats.power * 3 * stats.critMult), "bolts can crit");
}

const bolt = newGame(-1);
bolt.firebolt = true;
const before = bolt.map.join();
castBolt(bolt, { x: 3.5, y: 6 });
run(bolt, 600);
assert.ok(!bolt.bolts.length && bolt.map.join() === before, "firebolt fizzles on rock without breaking it");

const sip = newGame(-1);
sip.player.hp = 2;
assert.equal(drinkPotion(sip), false, "no potion, no sip");
sip.potions = 1;
assert.ok(drinkPotion(sip) && sip.player.hp === 14 && sip.potions === 0 && sip.pending.drank === 1);
sip.player.hp = 2;
sip.greater = 1;
sip.nextPotion = 0;
assert.ok(drinkPotion(sip) && sip.player.hp === sip.stats.maxHp && sip.greater === 0 && sip.pending.drankGreater === 1, "with no draughts left, Q falls back to a greater potion, which heals fully");
assert.equal(sip.pending.feats.greaterDrink, 1, "drinking a greater draught records the feat");
const pick = newGame(-1);
pick.player.hp = 2;
pick.potions = 1;
pick.greater = 1;
pick.drink = "greater";
assert.ok(drinkPotion(pick) && pick.greater === 0 && pick.potions === 1, "Q drinks the potion picked on the hotbar");

const chest = newGame(-1, den);
chest.monsters = [];
chest.player.x = chest.player.fromX = 9;
run(chest, 3000, {}, { x: 10.5, y: 2.5 });
assert.equal(chest.map[2 * W + 10], OPEN, "a chest breaks open");
assert.ok(chest.pending.breaks.some((b) => b.i === 2 * W + 10));
chest.trader = chest.player.y * W + chest.player.x - 2;
assert.equal(stationAt(chest), "trader", "walk up to Moss to trade");

assert.equal(dreamsFor(1).length, 4);
assert.equal(dreamsFor(10).length, 14);
const reachy = newGame(-1);
reachy.monsters = [];
reachy.nextSpawn = 1e12;
reachy.stats = { ...stats, reach: 2 };
run(reachy, 300, {}, null);
reachy.hover = { x: 3.5, y: 4.5 };
run(reachy, 20);
assert.notEqual(reachy.target, 4 * W + 3, "reach never mines through solid rock");
for (let t = 0; t < 1400 && reachy.map[3 * W + 5] !== OPEN; t += 1000 / 60)
  run(reachy, 1000 / 60, {}, { x: 5.5, y: 3.5 });
assert.equal(reachy.map[3 * W + 5], OPEN, "a tier 6+ pick mines a block two cells away");
assert.equal(reachy.player.x, 3, "without walking to it");

const wide = newGame(-1);
wide.monsters = [];
wide.nextSpawn = 1e12;
wide.stats = { ...stats, reach: 2, wide: true };
wide.player.x = wide.player.fromX = 6;
const start = Uint8Array.from(wide.map);
run(wide, 1400, {}, { x: 7.5, y: 2.5 });
for (const [cx, cy] of [
  [7, 2],
  [8, 2],
  [7, 1],
  [8, 1],
])
  assert.equal(wide.map[cy * W + cx], OPEN, `a 2x2 pick clears ${cx},${cy} too`);
const replay = Uint8Array.from(start);
for (const b of wide.pending.breaks) {
  const n = [b.i - 1, b.i + 1, b.i - W, b.i + W];
  assert.ok(
    n.some((k) => replay[k] === OPEN),
    "every 2x2 break touches open space when the server replays it",
  );
  replay[b.i] = OPEN;
}
const seam = newGame(-1, [
  "############",
  "#..........#",
  "#..........#",
  "#00AAAAA000#",
  "#0000000000#",
  "############",
]);
seam.monsters = [];
seam.nextSpawn = 1e12;
seam.stats = { ...stats, power: 20, vein: true, swingMs: 100 };
seam.player.x = seam.player.fromX = 3;
const seamStart = Uint8Array.from(seam.map);
run(seam, 380, { down: true });
for (let x = 3; x <= 7; x++) assert.equal(seam.map[3 * W + x], OPEN, `a starmetal pick cracks the whole vein (${x})`);
assert.equal(seam.map[3 * W + 8], seamStart[3 * W + 8], "but not the stone around it");
const seamReplay = Uint8Array.from(seamStart);
for (const b of seam.pending.breaks) {
  assert.ok(
    [b.i - 1, b.i + 1, b.i - W, b.i + W].some((k) => seamReplay[k] === OPEN),
    "vein breaks stay server-valid",
  );
  seamReplay[b.i] = OPEN;
}
const tank = newGame(-1);
tank.stats = { ...stats, armor: 0.3 };
const hp0 = tank.player.hp;
tank.monsters = [];
const brute = foe(tank, 1, 4, 2);
brute.dmg = 10;
run(tank, 100);
assert.equal(tank.player.hp, hp0, "a monster winds up before it bites");
assert.ok(brute.windupUntil > tank.now, "and shows it");
run(tank, 400);
assert.equal(hp0 - tank.player.hp <= 7 && hp0 - tank.player.hp > 0, true, "armor softens hits");

const burner = newGame(-1);
burner.monsters = [];
burner.stats = { ...stats, setBonus: 7, critZone: 1 };
const torch = foe(burner, 1, 4, 2);
torch.hp = torch.maxHp = 400;
torch.dmg = 0;
run(burner, 100, {}, { x: 4.5, y: 2.5 });
const afterHit = torch.hp;
assert.ok(torch.burnUntil > burner.now, "a Cinderite crit sets it burning");
run(burner, 1900);
assert.ok(torch.hp < afterHit, "and the fire keeps biting after the swing");

const slow = newGame(-1);
slow.monsters = [];
slow.stats = { ...stats, setBonus: 6, critZone: 1 };
const snail = foe(slow, 1, 4, 2);
snail.hp = snail.maxHp = 400;
snail.dmg = 0;
run(slow, 100, {}, { x: 4.5, y: 2.5 });
assert.ok(snail.slowUntil > slow.now, "a Starbiter crit slows it");

const hopper = newGame(
  -1,
  ["############", "#..........#", "#..........#", "#..........#", "#..........#", "#0000000000#", "############"],
  4,
);
hopper.monsters = [];
hopper.nextSpawn = 1e12;
hopper.stats = { ...stats, setBonus: 8 };
minY = 99;
run(hopper, 400, { jump: true });
assert.equal(minY, 2, "Featherlight jumps two blocks high");
const plain = newGame(
  -1,
  ["############", "#..........#", "#..........#", "#..........#", "#..........#", "#0000000000#", "############"],
  4,
);
plain.monsters = [];
plain.nextSpawn = 1e12;
minY = 99;
run(plain, 400, { jump: true });
assert.equal(minY, 3, "everyone else jumps one");
{
  const arc = newGame(-1, ["############", "#..........#", "#..........#", "#..........#", "############"], 3);
  const ys: number[] = [];
  step(arc, 1000 / 60, { ...none, jump: true }, null);
  for (let t = 0; t < 900; t += 1000 / 60) {
    step(arc, 1000 / 60, none, null);
    ys.push(playerPos(arc).y);
  }
  const top = ys.indexOf(Math.min(...ys));
  const jumps = ys.slice(1).map((y, i) => Math.abs(y - ys[i]));
  assert.ok(Math.max(...jumps) < 0.2, `the jump arc moves smoothly frame to frame (${Math.max(...jumps).toFixed(2)})`);
  assert.ok(ys.slice(0, top).every((y, i) => i === 0 || y <= ys[i - 1]) && ys.slice(top).every((y, i, a) => i === 0 || y >= a[i - 1]), "it rises, then falls, without wobbling");
}
{
  const leap = newGame(-1, ["############", "#..........#", "#..........#", "#..........#", "#000.000000#", "############"], 3);
  leap.monsters = [];
  leap.nextSpawn = 1e12;
  const x0 = leap.player.x;
  const y0 = leap.player.y;
  step(leap, 1000 / 60, { ...none, jump: true, right: true }, null);
  assert.equal(leap.player.x, x0 + 1, "jumping while holding a direction leaps diagonally");
  assert.equal(leap.player.y, y0 - 1, "and still rises a block");
  let last = playerPos(leap);
  let worst = 0;
  for (let t = 0; t < 1200; t += 1000 / 60) {
    step(leap, 1000 / 60, { ...none, right: true }, null);
    const now = playerPos(leap);
    worst = Math.max(worst, Math.hypot(now.x - last.x, now.y - last.y));
    last = now;
  }
  assert.ok(worst < 0.25, `a running leap moves smoothly (${worst.toFixed(2)})`);
  assert.ok(leap.player.x >= x0 + 3 && leap.player.y === y0, "a running leap clears a one-block gap and keeps going");
}
const sparky = newGame(-1);
sparky.monsters = [];
sparky.nextSpawn = 1e12;
sparky.stats = { ...stats, critZone: 1, chainCrit: true };
run(sparky, 100, { down: true });
assert.equal(sparky.dmg.size, 2, "a crit with a tier 8 charm sparks a free hit into a neighbouring block");
const dull = newGame(-1);
dull.monsters = [];
dull.nextSpawn = 1e12;
dull.stats = { ...stats, critZone: 1 };
run(dull, 100, { down: true });
assert.equal(dull.dmg.size, 1, "a plain crit stays on its block");
{
  const sick = newGame(-1);
  assert.deepEqual(effects(sick), [], "no effects on a fresh trip");
  sick.player.poisonUntil = sick.now + 3000;
  sick.dimUntil = sick.now + 1000;
  assert.deepEqual(effects(sick).map((e) => [e.key, e.left]), [["poison", 3000], ["dim", 1000]], "active effects list with time left");
  sick.now += 1500;
  assert.deepEqual(effects(sick).map((e) => e.key), ["poison"], "expired effects drop off");
}
{
  const bare = newGame(-1);
  const warded = newGame(-1);
  for (const g of [bare, warded]) {
    g.monsters = [];
    g.nextSpawn = 1e12;
    g.player.poisonUntil = g.now + 5000;
    g.info = { ...g.info, monsterDamage: 100 };
    g.stats = { ...g.stats, maxHp: 1000 };
    g.player.hp = 1000;
  }
  setBlessings(warded, { shield: 60_000 });
  run(bare, 900);
  run(warded, 900);
  const lost = (g: Game) => g.stats.maxHp - g.player.hp;
  assert.ok(lost(warded) < lost(bare) && lost(warded) >= lost(bare) * (1 - SHIELD_CUT) - 1, "the ward blessing softens every hit");
  assert.ok(effects(warded).some((e) => e.key === "shield"), "an active blessing shows as an effect");
  const lit = newGame(-1);
  const r = lightRadius(lit);
  setBlessings(lit, { glow: 60_000 });
  assert.equal(lightRadius(lit), r * GLOW_BOOST, "the glow blessing widens your light");
  const mend = newGame(-1);
  mend.monsters = [];
  mend.nextSpawn = 1e12;
  mend.player.hp = mend.stats.maxHp / 2;
  mend.player.lastHurt = mend.now;
  const unblessed = mend.player.hp;
  setBlessings(mend, { regen: 60_000 });
  run(mend, 1000);
  assert.ok(mend.player.hp > unblessed, "the mending blessing heals you outside torchlight");
  setBlessings(mend, {});
  assert.ok(!effects(mend).some((e) => e.key === "regen"), "an expired blessing drops off");
  const fallen = newGame(-1);
  fallen.player.hp = 0;
  fallen.fainted = true;
  revive(fallen);
  assert.ok(!fallen.fainted && fallen.player.hp === fallen.stats.maxHp, "a revive scroll stands you back up at full health");
  assert.ok(fallen.impacts.some((fx) => fx.style === "forge"), "reviving leaves a visible burst");
  loadTrip(fallen, saved, fallen.now);
  assert.equal(fallen.impacts.length, 0, "effects from the previous floor are cleared");
}
{
  const hall = newGame(-1, ["############", "#..........#", "#...A......#", "#0000000000#", "############"]);
  hall.nextSpawn = Infinity;
  hall.stats = { ...hall.stats, critZone: 0 };
  hall.player.hp = 10;
  hall.player.lastHurt = hall.now;
  const sixHours = 6 * 60 * 60 * 1000;
  let realTime = 1000;
  hall.blessingClock = () => realTime;
  setBlessings(hall, { christmas: sixHours, regen: 60_000 });
  step(hall, 1000, none, null);
  assert.ok(Math.abs(hall.player.hp - 10.4) < 1e-9, "Yuletide and Mending heal at the same rate without stacking");
  assert.equal(effects(hall).find(({ key }) => key === "christmas")?.left, sixHours);
  setBlessings(hall, { christmas: sixHours });
  const hp = hall.player.hp;
  hall.player.poisonUntil = hall.now + 1000;
  hall.player.nextPoison = Infinity;
  step(hall, 16, none, null);
  assert.equal(hall.player.hp, hp, "poison blocks Yuletide healing");
  run(hall, 2700, {}, { x: 4.5, y: 2.5 });
  assert.equal(hall.carried, 2, "the active blessing adds one to the client's ore count");
  realTime += sixHours;
  assert.ok(!effects(hall).some(({ key }) => key === "christmas"), "the blessing expires even if the game clock was paused");
  hall.map[at(4, 2)] = ORE0;
  hall.player.nextSwing = 0;
  run(hall, 2700, {}, { x: 4.5, y: 2.5 });
  assert.equal(hall.carried, 3, "the ore bonus expires with the blessing");
}
{
  const field = ["############", "#......0000#", "#......0000#", ...Array.from({ length: 15 }, (_, y) => (y === 6 ? "#.000000000#" : "#0000000000#")), "############"];
  const boom = newGame(-1, field);
  boom.monsters = [];
  boom.nextSpawn = 1e12;
  boom.seen.fill(1);
  boom.bombs = 1;
  const hp = boom.player.hp;
  boom.hover = { x: 1.5, y: 9.5 };
  bombKey(boom);
  assert.equal(boom.fuses.length, 0, "the first B only readies the bomb");
  bombKey(boom);
  assert.equal(boom.fuses.length, 1, "the second B lights it at the cursor");
  assert.equal(boom.bombs, 0, "lighting one spends it");
  run(boom, 2100);
  const at = (x: number, y: number) => boom.map[y * W + x];
  assert.ok(at(8, 9) === OPEN && at(1, 16) === OPEN && at(5, 14) === OPEN, "the blast clears everything 7 tiles out");
  assert.ok(at(6, 14) !== OPEN && at(2, 16) !== OPEN, "the blast is round, not square");
  assert.deepEqual(boom.pending.bombs, [{ i: 9 * W + 1, after: 0 }], "the blast is queued for the server in order");
  assert.equal(boom.player.hp, hp, "standing outside the ring keeps you safe");
  assert.equal(boom.feats.ownBlast, undefined, "an explosion outside reach gives no self-blast credit");
  assert.ok(boom.impacts.some((fx) => fx.style === "blast" && fx.x === 24 && fx.y === 152), "the shockwave starts at the fuse");
  run(boom, 650);
  assert.ok(!boom.impacts.some((fx) => fx.style === "blast"), "the shockwave expires during normal play");
  const close = newGame(-1, field);
  close.monsters = [];
  close.nextSpawn = 1e12;
  close.seen.fill(1);
  close.bombs = 1;
  close.stats = { ...close.stats, maxHp: 1000, armor: 0.25 };
  close.player.hp = 1000;
  close.hover = { x: 6.5, y: 2.5 };
  bombKey(close);
  bombKey(close);
  run(close, 2100);
  assert.equal(1000 - close.player.hp, BOMB_SELF_DMG * 0.75, "your own bomb hits you for 200, less armor");
  assert.equal(close.pending.feats.ownBlast, 1, "staying upright after a self-blast records the feat");
}
{
  const quiet = (gm: Game) => {
    gm.monsters = [];
    gm.nextSpawn = 1e12;
    return gm;
  };
  const shock = quiet(newGame(-1, rows.map((r, y) => (y === 2 ? "#......A000#" : r))));
  shock.shockOre = 0;
  run(shock, 4000, { right: true });
  run(shock, SHOCK_FUSE_MS + 50);
  assert.ok(shock.map[at(7, 2)] === OPEN && shock.charges.length === 0, "hizagkuur broken by the pick goes off");
  assert.ok(shock.player.hp < 20, "standing next to it when it goes off hurts");

  const glowing = quiet(newGame(-1, rows.map((r, y) => (y === 3 ? "#000A000000#" : r))));
  glowing.glowOre = 0;
  run(glowing, 1100);
  assert.ok(glowing.player.hp < 20, "byeshk next to you radiates through the rock");
  const far = quiet(newGame(-1));
  far.glowOre = 0;
  run(far, 1100);
  assert.equal(far.player.hp, 20, "byeshk four tiles off is harmless");

  const field = ["############", "#......0000#", "#......0000#", ...Array.from({ length: 15 }, (_, y) => (y === 6 ? "#.000000000#" : "#0000A00000#")), "############"];
  const safe = quiet(newGame(-1, field));
  safe.shockOre = 0;
  safe.seen.fill(1);
  safe.bombs = 1;
  safe.hover = { x: 1.5, y: 9.5 };
  bombKey(safe);
  bombKey(safe);
  run(safe, 2100);
  assert.ok(safe.map[12 * W + 5] === OPEN && safe.charges.length === 0, "bombed hizagkuur never sparks");
  assert.equal(safe.player.hp, 20, "bombing it from afar is safe");
}
{
  const wardRows = ["############", "#..........#", "#..........#", "############"];
  const ward = newGame(-1, wardRows);
  ward.nextSpawn = 1e12;
  ward.stats = { ...ward.stats, setBonus: WARD_SET, power: 10 };
  const near = addMonster(ward, 1, 5, 2);
  const far = addMonster(ward, 1, 9, 2);
  ward.monsters = [near, far];
  const [nearHp, farHp] = [near.hp, far.hp];
  run(ward, 50);
  assert.ok(near.hp < nearHp, "the Byeshk ward bites a monster two blocks away");
  assert.equal(far.hp, farHp, "monsters outside the ward are untouched");
  const shielded = newGame(-1, rows.map((r, y) => (y === 3 ? "#000A000000#" : r)));
  shielded.monsters = [];
  shielded.nextSpawn = 1e12;
  shielded.glowOre = 0;
  shielded.stats = { ...shielded.stats, setBonus: WARD_SET };
  run(shielded, 1100);
  assert.equal(shielded.player.hp, 20, "the ward keeps Byeshk radiation out");
}
{
  const lair = newGame(-1, ["############", ...Array.from({ length: 5 }, () => "#..........#"), "############"]);
  lair.monsters = [];
  lair.nextSpawn = 1e12;
  lair.seen.fill(1);
  const w = addMonster(lair, WYRM_KIND, 6, 5);
  assert.ok(occupies(w, 9, 3) && !occupies(w, 10, 5) && !occupies(w, 6, 2), "the wyrm fills a 4x3 footprint");
  const golem = addMonster(lair, 10, 2, 5);
  assert.ok(occupies(golem, 2, 3) && !occupies(golem, 2, 2), "the star golem stands three tiles tall");
  assert.ok(occupies(addMonster(lair, 8, 3, 5), 3, 4), "the cube stands two tiles tall");
  lair.monsters = lair.monsters.filter((m) => m === w);
  lair.player.x = lair.player.fromX = 5;
  lair.player.y = lair.player.fromY = 5;
  lair.lastInput = 1e15;
  w.hp = 1e6;
  step(lair, 16, { ...none, attack: true }, { x: 6.5, y: 4.5 });
  run(lair, 300);
  assert.ok(w.hp < 1e6 && w.x === 6, "the wyrm takes a pick hit but can't be knocked back");
  w.hp = 1;
  lair.player.nextSwing = 0;
  step(lair, 16, { ...none, attack: true }, { x: 6.5, y: 4.5 });
  run(lair, 300);
  assert.ok(!lair.monsters.includes(w) && lair.pending.wyrm, "slaying the wyrm tells the server");
  assert.ok(lair.impacts.some((fx) => fx.style === "wyrm" && fx.radius === 57), "the Wyrm defeat has a distinct burst");
}
{
  const breath = newGame(-1);
  breath.monsters = [];
  breath.nextSpawn = 1e12;
  const spit = { x: breath.player.x + 0.5, y: breath.player.y - 0.5, vx: 0, vy: 0, life: 100, dmg: 3 };
  breath.spits.push({ ...spit });
  run(breath, 20);
  assert.equal(breath.pending.feats.dragonBreath, 1, "a nonlethal Wyrm breath hit records survival");
  breath.spits.push({ ...spit, dmg: 100 });
  run(breath, 20);
  assert.equal(breath.player.hp, 0, "the next breath is lethal");
  assert.equal(breath.pending.feats.dragonBreath, 1, "a lethal Wyrm breath hit gives no survival credit");
}
{
  const width = 32;
  const map = ["#".repeat(width), `#${".".repeat(width - 2)}#`, `#...&${".".repeat(width - 6)}#`, "#".repeat(width)].join("");
  const den = newGame(-1);
  loadTrip(den, { depth: 1, w: width, map, ladders: [], torches: [], satchel: {}, wyrm: 2 * width + 24 }, 0);
  den.traps = [{ i: 2 * width + 3, key: "bones", phase: 0, armedAt: 0, sprung: false, fireAt: 0, firedAt: 0, hitCycle: -1, target: -1 }];
  den.startedAt = -20_000;
  den.nextSpawn = 0;
  const [wyrm] = den.monsters;
  run(den, 20, {}, { x: 4.5, y: 2.5 });
  assert.ok(!wyrm.awake, "the spawn lock starts before the wyrm wakes");
  assert.deepEqual(den.monsters.map((m) => m.kind), [WYRM_KIND], "a live wyrm keeps regular enemies off the floor");
  assert.equal(den.map[2 * width + 4], MIMIC, "the mimic stays in its chest");
  assert.equal(den.traps[0].sprung, false, "the bone rattle stays armed");

  den.player.x = den.player.fromX = 23;
  wyrm.hp = 1;
  run(den, 20, {}, { x: 24.5, y: 2.5 });
  assert.ok(den.pending.wyrm, "the wyrm was defeated");
  den.nextSpawn = 0;
  run(den, 20);
  assert.ok(den.monsters.some((m) => m.kind === 1), "regular spawns resume once the wyrm falls");

  den.player.x = den.player.fromX = 3;
  den.player.nextSwing = 0;
  run(den, 20, {}, { x: 4.5, y: 2.5 });
  assert.ok(den.monsters.some((m) => m.kind === MIMIC_KIND), "the mimic can wake after the wyrm falls");
  assert.equal(den.traps[0].sprung, true, "the bone rattle can trigger after the wyrm falls");
}
{
  const hall = newGame(-1, ["############", ...Array.from({ length: 4 }, () => "#..........#"), "############"]);
  hall.monsters = [];
  hall.nextSpawn = 1e12;
  hall.seen.fill(1);
  hall.lastInput = 1e15;
  hall.player.x = hall.player.fromX = 4;
  hall.player.y = hall.player.fromY = 4;
  const fire = addMonster(hall, ELEMENTAL_KIND, 7, 4);
  fire.nextMove = 1e15;
  const hp = hall.player.hp;
  run(hall, 1200);
  assert.ok(hall.player.hp < hp && hall.player.burnUntil > hall.now, "a fire elemental's breath burns you from 3 tiles off");
  assert.equal(hall.player.x, 3, "and its gust blows you back a tile");
  const before = fire.hp;
  hall.firebolt = true;
  hall.nextBolt = 0;
  assert.ok(castBolt(hall, { x: fire.x + 0.5, y: fire.y + 0.5 }), "the test bolt flies");
  run(hall, 600);
  assert.equal(fire.hp, before, "fire does nothing to it");
}
{
  const wide = newGame(-1);
  const map = Array.from({ length: 30 }, (_, y) => (y < 4 ? "#" + ".".repeat(18) + "#" : "#".repeat(20))).join("");
  loadTrip(wide, { depth: 1, map, w: 20, ladders: [], torches: [], satchel: {}, trader: null, motherlode: null, wares: null }, wide.now);
  assert.equal(wide.W, 20, "a trip brings its own map width");
  assert.equal(wide.H, 30, "and the height follows from the map");
  assert.equal(wide.seen.length, 600, "fog of war covers the whole bigger map");
}
{
  const yard = newGame(-1, ["############", "#..........#", "#..........#", "#..........#", "#0000000000#", "############"]);
  yard.monsters = [];
  yard.nextSpawn = 1e12;
  yard.seen.fill(1);
  yard.lastInput = 1e15;
  yard.player.x = yard.player.fromX = 2;
  yard.player.y = yard.player.fromY = 3;
  const bones = addMonster(yard, SKELETON_KIND, 7, 3);
  bones.rare = false;
  bones.nextMove = 1e15;
  bones.nextThrow = 0;
  const hp = yard.player.hp;
  run(yard, 3000);
  assert.ok(yard.player.hp < hp, "a skeleton miner lobs a bomb at you when it can see you");
  const chipped = [...yard.dmg.entries()].filter(([, e]) => e.d > 0);
  assert.ok(chipped.length > 0 && chipped.every(([i]) => yard.map[i] !== OPEN), "its bomb chips the rock where it lands without breaking any");
  assert.ok(bones.nextThrow - yard.now > 3000, "and it waits a long while before the next one");
}
console.log("mine.check ok");

const cave = ["############", "#...%..A...#", "#..........#", "#0000000000#", "############"];
const rich = newGame(-1, cave);
rich.monsters = [];
rich.nextSpawn = 1e12;
rich.stats = { ...rich.stats, critZone: 0 };
run(rich, 14_000, {}, { x: 4.5, y: 1.5 });
assert.equal(rich.map[W + 4], OPEN, "a saved single-block geode still shatters");
assert.ok(rich.pending.breaks.some((b) => b.i === W + 4), "and is reported for its loot");
assert.equal(rich.richFound, false, "no motherlode on this map");

{
  const formation = [
    "############",
    "#..........#",
    "#..........#",
    "#...:::....#",
    "#..:::::...#",
    "#..::%::...#",
    "#..:::::...#",
    "#...:::....#",
    "#0000000000#",
    "############",
  ];
  const geode = newGame(-1, formation, 7);
  geode.nextSpawn = 1e12;
  geode.stats = { ...geode.stats, critZone: 0 };
  const center = at(5, 5);
  const initial = geode.map.slice();
  const hit = (playerX: number, shellX: number) => {
    geode.player.x = geode.player.fromX = playerX;
    geode.player.nextSwing = 0;
    run(geode, 16, {}, { x: shellX + 0.5, y: 6.5 });
  };
  for (let i = 0; i < 10; i++) hit(2, 3);
  for (let i = 0; i < 9; i++) hit(8, 7);
  assert.equal(geode.dmg.size, 1, "both sides share one damage entry");
  assert.equal(geode.dmg.get(center)?.d, 57, "19 starter swings leave the geode intact");
  assert.equal(geode.map[center], GEODE);
  hit(8, 7);
  assert.deepEqual(geode.map, initial.map((cell) => isGeode(cell) ? OPEN : cell), "the whole geode opens together");
  assert.deepEqual(geode.pending.breaks, [{ i: at(7, 6), s: 20, c: 0 }], "one break reports the exposed finishing face");
  assert.equal(geode.pending.feats.geode, 1);
  assert.equal(geode.dmg.size, 0);

  const blast = newGame(-1, formation, 7);
  blast.fuses.push({ i: at(1, 1), at: 0 });
  run(blast, 16);
  assert.ok(!blast.map.some(isGeode), "a blast that clips the shell shatters the entire geode");
  assert.equal(blast.pending.feats.geode, 1);
  assert.equal(blast.pending.breaks.length, 0, "the bomb alone reports the shatter");
}

const lode = newGame(-1, cave);
lode.monsters = [];
lode.nextSpawn = 1e12;
lode.motherlode = W + 8;
lode.player.x = lode.player.fromX = 6;
run(lode, 50);
assert.ok(lode.warned.has("hum"), "the rock hums when a motherlode is near");
lode.sfx.length = 0;
run(lode, 4000, {}, { x: 7.5, y: 1.5 });
assert.ok(lode.richFound && lode.sfx.includes("motherlode"), "the first ore broken in it calls out the motherlode");
console.log("rewards ok");

const lamps = newGame(-1, cave);
for (const x of [2, 3, 5]) {
  lamps.player.x = x;
  placeTorch(lamps);
}
assert.equal(lamps.torches.size, 2, "torches stop at the trip's limit");
assert.ok(lamps.warned.has("torches"), "and the dwarf says he's out");

const duel = newGame(-1);
duel.monsters = [];
const dummy = foe(duel, 1, 5, 2);
dummy.hp = dummy.maxHp = 999;
dummy.stunUntil = 0;
dummy.dmg = 0;
dummy.moveMs = 1e9;
dummy.nextMove = 1e12;
duel.player.x = duel.player.fromX = 4;
duel.stats = { ...duel.stats, critZone: 0, swingMs: 100 };
run(duel, 20, { attack: true });
assert.equal(dummy.x, 6, "a hit knocks the monster back a tile");
assert.ok(dummy.stunUntil > duel.now, "and staggers it");
dummy.x = dummy.fromX = 5;
dummy.stunUntil = 0;
const hp1 = dummy.hp;
run(duel, 110, { attack: true });
dummy.x = dummy.fromX = 5;
run(duel, 110, { attack: true });
assert.equal(hp1 - dummy.hp, 3 + Math.round(3 * 1.5), "every third hit in a row smashes for half again");

const dodger = newGame(-1);
dodger.monsters = [];
const biter = foe(dodger, 1, 4, 2);
biter.dmg = 5;
biter.moveMs = 1e9;
biter.nextMove = 1e12;
const hp2 = dodger.player.hp;
run(dodger, 100);
assert.ok(biter.windupUntil > 0, "the bite is coming");
run(dodger, 50, { left: true, dash: true });
assert.ok(dodger.player.invulnUntil > dodger.now, "dashing grants a moment of safety");
run(dodger, 600);
assert.equal(dodger.player.hp, hp2, "dashing away dodges the bite");
assert.ok(dodger.player.nextDash > dodger.now, "the dash has a cooldown");

const rusher = newGame(-1);
rusher.monsters = [];
const passed = foe(rusher, 1, 4, 2);
passed.moveMs = 1e9;
passed.nextMove = 1e12;
const hp3 = passed.hp;
run(rusher, 50, { right: true, dash: true });
assert.equal(rusher.player.x, 5, "the dash carries you through the monster");
assert.equal(hp3 - passed.hp, stats.power, "and strikes it on the way");
const kicker = newGame(-1);
kicker.monsters = [];
kicker.stats = { ...stats, dashMult: 2 };
const kicked = foe(kicker, 1, 4, 2);
kicked.moveMs = 1e9;
kicked.nextMove = 1e12;
const hp4 = kicked.hp;
run(kicker, 50, { right: true, dash: true });
assert.equal(hp4 - kicked.hp, stats.power * 2, "boots scale the dash strike");

const feather = newGame(-1);
feather.monsters = [];
feather.stats = { ...stats, setBonus: 8, dashTiles: 3 };
run(feather, 50, { right: true, dash: true });
assert.equal(feather.player.x, 6, "a longer dash stat carries you further");
assert.ok(!feather.impacts.some((fx) => fx.style === "byeshkDash"), "other sets keep their own dash effects");
const byeshk = newGame(-1);
byeshk.monsters = [];
byeshk.stats = { ...stats, setBonus: WARD_SET };
const runeX = (byeshk.player.x + 0.5) * T;
const runeY = (byeshk.player.y + 1) * T - 3;
run(byeshk, 50, { left: true, dash: true });
run(byeshk, 160, { right: true });
assert.ok(byeshk.impacts.some((fx) => fx.style === "byeshkDash" && fx.x === runeX && fx.y === runeY), "Byeshk leaves a rune at the dash origin");
run(byeshk, 420);
assert.ok(!byeshk.impacts.some((fx) => fx.style === "byeshkDash"), "the dash rune fades out");
const quick = newGame(-1);
quick.stats = { ...stats, dashMs: 800 };
run(quick, 50, { right: true, dash: true });
assert.ok(quick.player.nextDash - quick.now <= 800, "faster boots recharge the dash sooner");
console.log("combat ok");

assert.equal(pickSwing(1e9, false).active, false, "a resting pick isn't swinging");
assert.ok(pickSwing(20, false).off < pickSwing(0, false).off, "the swing winds up first");
assert.ok(pickSwing(100, false).trail, "the strike leaves a motion trail");
assert.ok(pickSwing(105, true).off > pickSwing(105, false).off, "a smash swings further");
assert.ok(pickSwing(105, true).spark && !pickSwing(105, false).spark, "and sparks");
assert.ok(pickSwing(105, false, true).off > pickSwing(105, true).off, "the cleave sweeps farther than a smash");

for (const pickaxe of [7, 8, 9, 10]) {
  const hall = newGame(-1, ["############", "#..........#", "#..........#", "############"]);
  hall.monsters = [];
  hall.player.x = hall.player.fromX = 4;
  hall.stats = { ...stats, power: 10, critZone: 0, cleave: pickaxe >= 8 };
  hall.tiers = { ...hall.tiers, pickaxe };
  const foes = [[5, 2], [4, 2], [3, 2], [5, 1], [6, 2]].map(([x, y]) => {
    const m = addMonster(hall, 1, x, y);
    m.hp = m.maxHp = 100;
    m.nextMove = m.nextHit = Infinity;
    return m;
  });
  step(hall, 16, none, { x: 5.5, y: 2.5 });
  assert.deepEqual(foes.map((m) => m.hp), pickaxe >= 8 ? [90, 94, 94, 100, 100] : [90, 100, 100, 100, 100]);
  assert.equal(hall.player.cleaving, pickaxe >= 8);
}

for (const setBonus of [8, 9, 10]) {
  const hall = newGame(-1, ["############", "#..........#", "#..........#", "############"]);
  hall.monsters = [];
  hall.stats = { ...stats, maxHp: 100, setBonus, armor: 0.3 };
  hall.info = { ...hall.info, monsterDamage: 100 };
  const p = hall.player;
  p.hp = 50;
  run(hall, 1000);
  const elite = setBonus >= 9;
  assert.ok(Math.abs(p.hp - (50 + (elite ? hall.now * 0.002 : 0))) < 1e-8, "the two elite sets regenerate health without a torch");
  p.hp = 100;
  hall.traps = [{ i: at(p.x, p.y), key: "magma", phase: 0, armedAt: 0, sprung: false, fireAt: 0, firedAt: -1e9, hitCycle: -1, target: -1 }];
  step(hall, 16, none, null);
  assert.equal(p.hp, elite ? 93 : 86, "fire resistance halves the damage remaining after armor");
  assert.equal(p.burnUntil > hall.now, !elite, "only the two elite sets are immune to ignition");

  p.hp = 100;
  p.burnUntil = 0;
  hall.traps[0].key = "frost";
  hall.now = 3000;
  step(hall, 16, none, null);
  assert.equal(p.hp, elite ? 98 : 96, "cold resistance halves damage before rounding");
  assert.ok(p.chilledUntil > hall.now, "resistance keeps the chill status");
}

for (const setBonus of [9, 10]) {
  const hall = newGame(-1, ["############", "#..........#", "#..........#", "############"]);
  hall.monsters = [];
  hall.stats = { ...stats, setBonus, critZone: 0, critMult: 4 };
  const m = addMonster(hall, 1, hall.player.x + 1, hall.player.y);
  m.hp = m.maxHp = 100;
  step(hall, 16, { ...none, right: true, dash: true }, null);
  assert.equal(m.hp, 100 - stats.power * (setBonus === 10 ? 4 : 2), "Adamantine doubles dash damage and Starmetal always crits");
  assert.ok(m.stunUntil > hall.now && Math.abs(m.x - m.fromX) === 2, "both sets stagger and knock back dash targets");
}
console.log("pick ok");

const wardHall = newGame(-1);
wardHall.monsters = [];
wardHall.nextSpawn = 1e12;
wardHall.player.x = wardHall.player.fromX = 4;
wardHall.stats = { ...wardHall.stats, critZone: 0, swingMs: 100 };
const raider = foe(wardHall, 6, 5, 2);
raider.ward = 2;
raider.poise = 2;
raider.stunUntil = 0;
raider.moveMs = 1e9;
raider.nextMove = 1e12;
raider.nextHit = 1e12;
const raiderHp = raider.hp;
run(wardHall, 250, { attack: true });
assert.equal(raider.hp, raiderHp, "a warded duergar shrugs off the pickaxe");
wardHall.firebolt = true;
for (let k = 0; k < 2; k++) {
  wardHall.nextBolt = 0;
  castBolt(wardHall, { x: raider.x + 0.5, y: raider.y + 0.5 });
  run(wardHall, 300);
}
assert.equal(raider.ward, 0, "two firebolts shatter the ward");
assert.equal(raider.hp, raiderHp, "the bolts spent themselves on the ward");
raider.stunUntil = 0;
raider.x = raider.fromX = 5;
run(wardHall, 20, { attack: true });
assert.ok(raider.hp < raiderHp, "then steel bites");
assert.equal(raider.x, 5, "a tough monster shrugs off one plain hit without staggering");
console.log("ward ok");

const goo = newGame(-1);
goo.monsters = [];
goo.player.x = goo.player.fromX = 4;
goo.info = { ...goo.info, monsterHp: 11741 };
goo.stats = { ...goo.stats, power: 1376, critZone: 0, swingMs: 100 };
const cube = addMonster(goo, CUBE_KIND, 5, 2);
assert.equal(cube.hp, 18786, "the parent keeps its full depth-8 health");
cube.hp = 1;
run(goo, 20, { attack: true });
const halves = goo.monsters.filter((m) => m.kind === CUBE_KIND);
assert.equal(halves.length, 2, "a slain cube splits in two");
assert.ok(halves.every((m) => m.gen === 1 && m.hp === 9393 && m.dmg > 0), "into halves that still bite");
assert.equal(goo.pending.kills, 1, "only the parent cube pays out loot");
assert.ok(!halves.some((m) => m.x === goo.player.x), "the halves never land on the dwarf");
const half = halves.find((m) => m.x === 5);
assert.ok(half);
half.hp = 1;
goo.player.nextSwing = 0;
run(goo, 20, { attack: true });
const cubelets = goo.monsters.filter((m) => m.gen === 2);
assert.equal(cubelets.length, 2, "a half splits into two tiny cubelets");
assert.ok(cubelets.every((m) => m.hp === 1174 && m.dmg === 0), "a Cinderite pick can clear each harmless cubelet in one swing");

const boop = newGame(-1);
boop.monsters = [];
boop.player.x = boop.player.fromX = 4;
const cubelet = foe(boop, 8, 5, 2);
Object.assign(cubelet, { gen: 2, dmg: 0, stunUntil: 0, nextHit: 0, nextMove: 1e12, ward: 0, poise: 1 });
const boopHp = boop.player.hp;
run(boop, 700);
assert.equal(boop.player.hp, boopHp, "a tiny cubelet deals no damage");
assert.equal(boop.player.x, 3, "but boops the dwarf back a tile");
assert.equal(boop.feats.bounced, 1, "which counts toward Bouncy Castle");
console.log("cube ok");

const xornHall = newGame(-1);
xornHall.monsters = [];
xornHall.nextSpawn = 1e12;
xornHall.player.x = xornHall.player.fromX = 4;
xornHall.info = { ...xornHall.info, monsterHp: 100 };
xornHall.stats = { ...xornHall.stats, power: 20, critZone: 0, critMult: 2 };
const xorn = addMonster(xornHall, XORN_KIND, 5, 2);
xorn.nextMove = xorn.nextHit = 1e12;
const xornHp = xorn.hp;
run(xornHall, 20, { attack: true });
assert.equal(xorn.hp, xornHp - 15, "stone hide blocks 25 percent of a plain hit");
xornHall.firebolt = true;
assert.ok(castBolt(xornHall, { x: 5.5, y: 1.6 }));
run(xornHall, 200);
assert.equal(xorn.hp, xornHp - 15 - 60, "Firebolt bypasses stone hide");
xornHall.stats.critZone = 1;
xornHall.player.nextSwing = 0;
run(xornHall, 20, { attack: true });
assert.equal(xorn.hp, xornHp - 15 - 60 - 40, "a crit bypasses stone hide");
console.log("xorn ok");

const tough = newGame(-1);
tough.monsters = [];
tough.nextSpawn = 1e12;
tough.stats = { ...stats, power: 1e6, critZone: 0, swingMs: 100 };
tough.player.x = tough.player.fromX = 6;
const below = (tough.player.y + 1) * W + 6;
const wasCell = tough.map[below];
run(tough, 20, { down: true });
assert.equal(tough.map[below], wasCell, "even a legendary pick can't one-shot stone");
run(tough, 120, { down: true });
assert.notEqual(tough.map[below], wasCell, "but it's through on the second swing");
assert.ok(minSwings(STONE, 0, 1) === 2 && minSwings(ORE0, 0, 1) === 3, "ore takes longer than stone");
assert.ok(minSwings(STONE, 2, 1) === 2 && minSwings(STONE, 4, 3) === 2, "two tiers over the depth still needs the full count");
assert.ok(minSwings(STONE, 3, 1) === 1 && minSwings(ORE0, 5, 1) === 2, "a far stronger pick shaves a swing off");
assert.ok(minSwings(ORE0, 9, 1) === 2, "but ore never drops to one");
console.log("tough ok");

const forge = newGame(-1, [
  "############",
  "#..........#",
  "#..........#",
  "#AAAAAAAAAA#",
  "############",
]);
forge.monsters = [];
forge.nextSpawn = 1e12;
forge.hotOre = 0;
forge.player.x = forge.player.fromX = 4;
forge.player.y = forge.player.fromY = 2;
const forgeHp = forge.player.hp;
run(forge, 1100);
assert.ok(forge.player.hp < forgeHp, "standing on Scorching Cinder burns");
const cool = newGame(-1, ["############", "#..........#", "#..........#", "#AAAAAAAAAA#", "############"]);
cool.monsters = [];
cool.nextSpawn = 1e12;
cool.player.x = cool.player.fromX = 4;
cool.player.y = cool.player.fromY = 2;
run(cool, 1100);
assert.equal(cool.player.hp, cool.stats.maxHp, "ordinary ore is safe to stand on");
console.log("hot ore ok");

{
  const ore = ORE_ART.findIndex(({ name }) => name === "Hizagkuur");
  const tile = oreTile(ore, 6);
  assert.ok(tile.length === 16 && tile.every((row) => row.length === 16), "Hizagkuur fits a mine tile");
  assert.equal(tile[0][0], stoneTile(6, ore + 3)[0][0], "Hizagkuur keeps the surrounding stone");
  const pixels = tile.flat();
  assert.ok(pixels.includes(ORE_ART[ore].color) && pixels.includes("#ebfcff"), "Hizagkuur has bronze and a bright fracture");
  assert.ok(!pixels.includes("#ff00ff"), "Hizagkuur uses a defined palette");
}

assert.equal(FORGE_LEVELS.length, 10, "one forge level per gear tier");
for (const L of FORGE_LEVELS)
  for (const flick of [false, true]) {
    const s = forgeSprite(L.level, flick, 7);
    assert.equal(s.length, FORGE_H, `forge ${L.level} height`);
    assert.ok(s.every((r) => r.length === FORGE_W), `forge ${L.level} width`);
    assert.ok(!s.flat().includes("#ff00ff"), `forge ${L.level} palette`);
  }
console.log("forge ok");
for (let t = 4; t <= 10; t++) {
  const a = alloyIcon(t, "#8fb8cc");
  assert.ok(a.length === 16 && a.every((r) => r.length === 16), `alloy ${t} is 16x16`);
  assert.ok(!a.flat().includes("#ff00ff"), `alloy ${t} palette`);
}

{
  const base = { power: 10, swingMs: 500, light: 3, maxHp: 50, critZone: 0.2, critMult: 2, luck: 0.1, yield: 1, capacity: 100, maxDepth: 3, reach: 1, wide: false, vein: false, oreSight: 0, chainCrit: false } as unknown as MiningStats;
  const pick = statRows("pickaxe", base, { ...base, power: 20, wide: true });
  assert.equal(pick.rows.find((r) => r.label === "Damage")?.gain, "+10");
  assert.equal(pick.rows.find((r) => r.label === "Reach")?.gain, null);
  assert.deepEqual(pick.perks, [{ label: "Digs 2×2", fresh: true }]);
  const charm = statRows("charm", base, { ...base, critZone: 0.25 });
  assert.equal(charm.rows.find((r) => r.label === "Crit chance")?.gain, "+5%");
  assert.equal(statRows("helm", base, base).rows.some((r) => r.label === "Ore sense"), false);
}
console.log("stat rows ok");
{
  const ores = [
    { key: "copper", name: "Copper", value: 1 },
    { key: "tin", name: "Tin", value: 2 },
    { key: "iron", name: "Iron", value: 3 },
  ] as never;
  const rows = renownBreakdown(ores, { copper: 10, iron: 5 });
  assert.deepEqual(rows.map((r) => [r.name, r.total, r.index]), [["Iron", 15, 2], ["Copper", 10, 0]]);
}
console.log("renown breakdown ok");
{
  const g = newGame(-1);
  g.oreNames = ["Copper", "Tin"];
  g.oreColors = ["#c8743a", "#aaaaaa"];
  g.texts = [];
  showLoot(g, W + 2, [{ index: 1, n: 4 }, { index: 0, n: 12000 }]);
  assert.deepEqual(g.texts.map((t) => t.text), ["+12K Copper", "+4 Tin"]);
  assert.ok(g.texts[1].y < g.texts[0].y);
  showLoot(g, W + 2, []);
  assert.match(g.notes[0].text, /Satchel full/);
}
console.log("loot popups ok");
{
  const g = newGame(-1);
  const base = lightRadius(g);
  g.depth = 10;
  assert.ok(Math.abs(lightRadius(g) - base * 0.6) < 1e-9, "the lantern shrinks to 60% at the bottom");
  g.boons.add("oil");
  assert.ok(Math.abs(lightRadius(g) - base * 0.9) < 1e-9, "Moss's lamp oil burns half again as far");
  g.boons.clear();
  g.depth = 1;
  assert.ok(inTorchlight(g, g.liftX, g.liftY), "the lift torch lets you mend");
  const hp = g.stats.maxHp;
  g.player.hp = hp / 2;
  g.now = 10_000;
  run(g, 1000);
  assert.ok(g.player.hp > hp / 2 + hp * 0.05, "resting by the lift heals faster than a torch");
  const far = { x: g.W - 2, y: g.H - 2 };
  assert.ok(!inTorchlight(g, far.x, far.y), "far tunnels are dark");
  g.torches.add((far.y - TORCH_LIGHT) * g.W + far.x);
  assert.ok(inTorchlight(g, far.x, far.y), "a torch lights its radius");
}
console.log("torchlight ok");
{
  const g = newGame(-1);
  g.liftY = 1;
  const p = g.player;
  g.map[at(9, 5)] = OPEN;
  g.map[at(9, 6)] = OPEN;
  p.x = p.fromX = 9;
  p.y = p.fromY = 6;
  p.hp = 1;
  p.lastHurt = -1e9;
  step(g, 1000, none, null);
  assert.equal(p.hp, 1, "no healing in the dark");
  assert.equal(torchlightAt(g, p.x, p.y - 1), null);
  g.torches.add((p.y - 1) * g.W + p.x);
  assert.equal(torchlightAt(g, p.x, p.y - 1), "regular");
  step(g, 1000, none, null);
  const normalHealing = p.hp - 1;
  assert.ok(normalHealing > 0, "torchlight mends wounds");

  const torchCell = at(9, 5);
  g.torches.delete(torchCell);
  assert.ok(!inTorchlight(g, 9 - TORCH_LIGHT * 2, 5), "the fixture is outside normal torchlight");
  g.holyTorchStock = 1;
  placeTorch(g, "holy");
  placeTorch(g, "holy");
  assert.deepEqual(takePending(g)?.holyTorches, [torchCell], "only one holy torch can be planted in the same spot");
  assert.equal(g.holyTorchStock, 0);
  assert.equal(g.torchStock, 2, "planting a holy torch spends no regular torch");
  assert.ok(inTorchlight(g, 9 - TORCH_LIGHT * 2, 5), "holy light reaches twice as far");
  assert.ok(!inTorchlight(g, 0, 5), "holy light stops beyond its range");
  assert.equal(torchlightAt(g, p.x, p.y - 1), "holy");
  assert.equal(torchlightAt(g, g.liftX, g.liftY - 1), "holy", "the holy badge wins when the fields overlap");
  g.holyTorches.delete(torchCell);
  g.torches.delete(torchCell);
  assert.equal(torchlightAt(g, g.liftX, g.liftY - 1), "lift");
  g.holyTorches.add(torchCell);
  g.torches.add(torchCell);
  p.hp = 1;
  step(g, 1000, none, null);
  assert.ok(Math.abs(p.hp - 1 - normalHealing * 2) < 1e-9, "holy light heals twice as fast");
  p.lastHurt = g.now;
  const healingBeforeHit = p.hp;
  step(g, 2500, none, null);
  assert.equal(torchRestLeft(g), 500, "the countdown uses the current time since damage");
  assert.equal(p.hp, healingBeforeHit, "torch healing is paused during the cooldown");
  step(g, 516, none, null);
  assert.equal(torchRestLeft(g), 0);
  assert.ok(p.hp > healingBeforeHit, "healing resumes after the countdown");

  const tripMap = rows.map((row, y) => y === 5 ? `${row.slice(0, 9)}.${row.slice(10)}` : row).join("");
  loadTrip(g, { depth: 1, map: tripMap, ladders: [], torches: [], holyTorches: [torchCell], satchel: {}, trader: null, motherlode: null, wares: null }, g.now);
  assert.ok(g.holyTorches.has(torchCell) && g.torches.has(torchCell), "holy torches survive a trip reload");
  assert.equal(g.seen[at(1, 5)], 1, "reloaded holy torches reveal the full radius");
}
console.log("torch healing ok");

{
  const hall = newGame(-1, [
    "############",
    "#..........#",
    "#00000...00#",
    "#0000000000#",
    "#0000000000#",
    "#0000000000#",
    "############",
  ]);
  hall.nextSpawn = Infinity;
  const { player } = hall;
  player.x = player.fromX = 7;
  const map = hall.map.slice();
  const random = Math.random;
  Math.random = () => 0;
  try {
    const worm = rarify(hall, addMonster(hall, SALAMANDER_KIND, 5, 2), true);
    worm.nextMove = 0;
    const advance = () => step(hall, Math.max(1, worm.nextMove - hall.now + 1), none, null);
    assert.equal(worm.def.name, "Magma Worm");
    assert.ok(occupies(worm, 1, 2), "a new Magma Worm spans five blocks");
    player.x = player.fromX = 6;
    assert.ok(!strikable(hall, worm), "buried segments leave the wall mineable");
    player.x = player.fromX = 7;
    advance();
    assert.equal(worm.x, 6);
    assert.equal(player.burnUntil, 0, "nearby rock and air stay safe before contact");
    for (let i = 0; i < 4; i++) advance();
    assert.equal(worm.x, 10, "it keeps going through the player and into the rock beyond");
    assert.equal(worm.windupUntil, 0, "it never winds up an attack");
    assert.ok(player.burnUntil > hall.now && player.hp < hall.stats.maxHp, "contact applies burn damage");
    assert.deepEqual(hall.map, map, "burrowing does not alter terrain");
    player.burnUntil = 0;
    advance();
    assert.equal(worm.x, 10);
    assert.equal(worm.y, 3, "the worm turns before the bedrock boundary");
    assert.ok(occupies(worm, 7, 2) && strikable(hall, worm), "the tail remains hittable far from the head");
    run(hall, 200);
    assert.ok(player.burnUntil > hall.now, "the tail alone can set the player on fire");
    worm.hp = 1;
    run(hall, 16, {}, { x: 7.5, y: 2.5 });
    assert.ok(!hall.monsters.includes(worm), "a swing can finish the worm through an exposed segment");
    assert.equal(hall.pending.salamanders, 1, "the variant retains salamander kill credit");
  } finally {
    Math.random = random;
  }
}

{
  const width = 32;
  const map = ["#".repeat(width), `#${".".repeat(width - 2)}#`, `#${".".repeat(width - 2)}#`, "#".repeat(width)].join("");
  const hall = newGame(-1);
  loadTrip(hall, { depth: 1, w: width, map, ladders: [], torches: [], satchel: {} }, 0);
  hall.depth = 7;
  hall.startedAt = -20_000;
  const rollSpawn = (roll: number, rolls: number[] = []) => {
    const random = Math.random;
    Math.random = () => rolls.shift() ?? roll;
    try {
      hall.nextSpawn = 0;
      step(hall, 16, none, null);
    } finally {
      Math.random = random;
    }
  };
  rollSpawn(0.05);
  const [undead] = hall.monsters;
  assert.equal(undead.def.name, "Undead Duergar");
  assert.equal(undead.ward, 0);
  assert.equal(undead.maxHp, 60, "the undead duergar has triple its previous max health");
  assert.equal(undead.hp, undead.maxHp, "the undead duergar spawns at full health");
  assert.equal(hall.monsters.length, 1, "an undead duergar replaces the entire duergar pack");
  rollSpawn(0.2);
  assert.equal(hall.monsters.length, 1, "later duergar rolls are blocked while the undead duergar lives");
  rollSpawn(0.9);
  assert.ok(hall.monsters.some((m) => m.kind === 7), "other species still spawn");
  undead.hp = 0;
  rollSpawn(0.2);
  assert.equal(hall.monsters.filter((m) => m.kind === DUERGAR_KIND && m.hp > 0 && !m.rare).length, 2, "raider packs resume afterward");
  rollSpawn(0.05);
  assert.ok(!hall.monsters.some((m) => m.rare && m.hp > 0), "an undead duergar can't join living raiders");
  hall.monsters = [];
  rollSpawn(0.9, [0.5, 0.9, 0.9, 0, 0]);
  assert.ok(hall.monsters.some((m) => m.kind === SALAMANDER_KIND && m.wormBody), "a rare salamander can spawn as a Magma Worm");
}

{
  const hall = newGame(-1);
  hall.stats = { ...hall.stats, armor: 0.5 };
  const undead = rarify(hall, addMonster(hall, DUERGAR_KIND, hall.player.x + 1, hall.player.y), true);
  undead.hp = 10;
  undead.dmg = 10;
  const strike = () => {
    undead.windupUntil = hall.now + 1;
    step(hall, 16, none, null);
  };
  strike();
  assert.equal(hall.player.hp, hall.stats.maxHp - 5);
  assert.equal(undead.hp, 12.5, "lifesteal uses damage after armor");
  hall.player.invulnUntil = hall.now + 100;
  strike();
  assert.equal(undead.hp, 12.5, "a dodged strike heals nothing");
  hall.player.invulnUntil = 0;
  undead.hp = undead.maxHp - 1;
  strike();
  assert.equal(undead.hp, undead.maxHp, "lifesteal cannot overheal");
  undead.hp = 10;
  hall.player.hp = 2;
  strike();
  assert.equal(undead.hp, 11, "lifesteal excludes overkill damage");
}

{
  const hall = newGame(-1, ["############", "#..........#", "#..........#", "############"]);
  const skeleton = addMonster(hall, SKELETON_KIND, 9, 2);
  const zombie = rarify(hall, addMonster(hall, SKELETON_KIND, 4, 2), true);
  const undead = rarify(hall, addMonster(hall, DUERGAR_KIND, 5, 2), true);
  const outside = addMonster(hall, SKELETON_KIND, 10, 2);
  const rat = addMonster(hall, 1, 2, 2);
  for (const m of hall.monsters) m.nextHit = m.nextMove = m.nextThrow = 1e12;
  const first = at(1, 2);
  const second = at(2, 2);
  hall.torches.add(first).add(second);
  step(hall, 1000, none, null);
  assert.ok(hall.monsters.every((m) => m.hp === m.maxHp), "regular torchlight harms nothing");
  hall.holyTorches.add(first);
  const exposed = [skeleton, zombie, undead];
  step(hall, 1000, none, null);
  for (const m of exposed) assert.ok(Math.abs(m.hp / m.maxHp - 0.92) < 1e-9, "one second burns 8% of max HP");
  assert.equal(outside.hp, outside.maxHp, "holy damage stops at the light radius");
  assert.equal(rat.hp, rat.maxHp, "holy light spares living enemies");
  hall.holyTorches.add(second);
  step(hall, 1000, none, null);
  for (const m of exposed) assert.ok(Math.abs(m.hp / m.maxHp - 0.84) < 1e-9, "overlapping torches burn at the same rate");
  skeleton.hp = undead.hp = 1;
  step(hall, 1000, none, null);
  assert.ok(skeleton.revived && skeleton.hp > 0, "holy damage honors the skeleton's one revive");
  assert.equal(hall.pending.feats.kill6, 1, "a holy torch kill counts toward duergar kills");
  skeleton.hp = 1;
  step(hall, 1000, none, null);
  assert.ok(!hall.monsters.includes(skeleton), "holy damage can finish a revived skeleton");
}
console.log("undead duergar and holy torch combat ok");

{
  const TW = 40;
  const map = new Uint8Array(TW * 10).fill(STONE);
  for (let y = 2; y <= 7; y += 5) for (let x = 1; x < TW - 1; x++) map[y * TW + x] = OPEN;
  const fake = (depth: number) => ({ W: TW, map, liftX: 3, trader: -1, depth }) as unknown as Game;
  assert.equal(placeTraps(fake(1), "seed").length, 0, "no traps at depth 1");
  const two = placeTraps(fake(2), "seed");
  assert.ok(two.length > 0 && two.every((t) => t.key === "spikes"), "depth 2 brings spike plates");
  assert.deepEqual(placeTraps(fake(2), "seed"), two, "same map, same traps");
  assert.ok(two.every((t) => t.i % TW > 11 && map[t.i + TW] !== OPEN), "on a floor, away from the lift");
  const deep = placeTraps(fake(10), "seed");
  assert.ok(new Set(deep.map((t) => t.key)).size >= 3, "the deep mixes old traps with new");

  const g = newGame(-1);
  const p = g.player;
  g.traps = [{ i: p.y * g.W + p.x, key: "spikes", phase: 0, armedAt: 0, sprung: false, fireAt: 0, firedAt: -1e9, hitCycle: -1, target: -1 }];
  const before = p.hp;
  step(g, 16, none, null);
  assert.ok(p.hp < before, "a spike plate jabs");
  const after = p.hp;
  step(g, 16, none, null);
  assert.equal(p.hp, after, "and needs a moment to re-arm");
}
console.log("traps ok");
{
  const g = newGame(-1, ["############", "#..........#", "#..........#", "#0000000000#", "############"]);
  const p = g.player;
  g.stats = { ...g.stats, maxHp: 100 };
  g.info = { ...g.info, monsterDamage: 32 };
  g.traps = [{ i: at(4, 2), key: "frost", phase: 0, armedAt: 0, sprung: false, fireAt: 0, firedAt: -1e9, hitCycle: -1, target: -1 }];
  const fire = addMonster(g, ELEMENTAL_KIND, 5, 1);
  const lateFire = addMonster(g, ELEMENTAL_KIND, 7, 2);
  const rat = addMonster(g, 1, 4, 2);
  for (const m of g.monsters) m.nextHit = m.nextMove = Infinity;
  p.hp = 100;
  p.x = p.fromX = 6;
  g.now = 2500;
  step(g, 16, none, null);
  assert.equal(p.hp, 100, "the frost warning is safe");
  assert.equal(fire.hp, fire.maxHp, "the warning does not damage Fire Elementals");

  g.now = 3000;
  p.x = p.fromX = 7;
  step(g, 16, none, null);
  assert.equal(p.hp, 100, "the gust only reaches two tiles sideways");
  assert.equal(fire.hp, fire.maxHp - 1, "an active vent damages an elemental even with the player outside it");
  assert.equal(lateFire.hp, lateFire.maxHp, "an elemental outside the cloud is safe");
  assert.equal(rat.hp, rat.maxHp, "the frost vent spares other monsters");

  p.x = p.fromX = 6;
  lateFire.x = lateFire.fromX = 6;
  g.map[at(5, 1)] = g.map[at(5, 2)] = STONE;
  step(g, 16, none, null);
  assert.equal(p.hp, 100, "stone blocks the gust");
  assert.equal(lateFire.hp, lateFire.maxHp, "stone shields an elemental from the gust");

  g.map[at(5, 1)] = g.map[at(5, 2)] = OPEN;
  step(g, 16, none, null);
  assert.equal(p.hp, 95, "an adjacent tile takes light cold damage");
  assert.equal(lateFire.hp, lateFire.maxHp - 1, "an elemental can enter mid-gust and take its own hit");
  assert.ok(p.chilledUntil > g.now && effects(g).some((effect) => effect.key === "chill"));
  assert.ok(!effects(g).some((effect) => effect.key === "slow"), "one badge explains the frost slow");
  run(g, 300);
  assert.equal(p.hp, 95, "the cloud only damages once per gust");
  assert.equal(fire.hp, fire.maxHp - 1, "an elemental also takes damage only once per gust");

  g.monsters = [fire];
  step(g, 16, { ...none, right: true }, null);
  const chilledWalk = p.dur;
  g.now = p.chilledUntil + 1;
  p.t = p.dur;
  step(g, 16, { ...none, left: true }, null);
  assert.equal(chilledWalk, p.dur * 1.5, "walking slows while chilled and recovers when the chill expires");

  fire.hp = 1;
  g.now = 7200;
  step(g, 16, none, null);
  assert.ok(!g.monsters.includes(fire), "the next gust can finish an elemental");
  assert.equal(g.pending.feats.kill13, 1, "the vent kill counts as a Fire Elemental kill");
}
{
  const g = newGame(-1);
  g.player.x = g.player.y = 5;
  const foe = (x: number, y: number, fromX = x, fromY = y, t = 1, dur = 1) =>
    ({ x, y, fromX, fromY, t, dur }) as Parameters<typeof strikable>[1];
  assert.ok(strikable(g, foe(6, 5)), "next to you");
  assert.ok(!strikable(g, foe(7, 5)), "two tiles off is out of reach");
  assert.ok(strikable(g, foe(7, 5, 6, 5, 10, 100)), "still hittable while it slides away");
  assert.ok(strikable(g, foe(6, 6)), "diagonal below, in a dip");
  assert.ok(strikable(g, foe(6, 6), 1) && !strikable(g, foe(6, 6), -1), "facing matters");
}
console.log("strikes ok");
{
  const g = newGame(-1);
  const p = g.player;
  g.embers.set(p.y * g.W + p.x, g.now + 3000);
  step(g, 16, none, null);
  assert.ok(p.burnUntil > g.now, "salamander embers set you burning");

  const h = newGame(-1);
  const q = h.player;
  const startX = q.x;
  q.rootUntil = h.now + 1000;
  step(h, 16, { ...none, right: true }, null);
  assert.equal(q.x, startX, "engulfed: you can't walk away");
  q.rootUntil = 0;
  step(h, 16, { ...none, right: true }, null);
  step(h, 16, { ...none, left: true }, null);
  assert.notEqual(q.x, startX, "free again, you can walk");
}
console.log("enemy traits ok");
{
  const g = newGame(
    -1,
    ["############", "#..........#", "#..........#", "#..........#", "#..........#", "#0000000000#", "############"],
    4,
  );
  const p = g.player;
  g.monsters = [];
  g.nextSpawn = 1e12;
  g.carried = g.stats.capacity + 1;
  const y = p.y;
  step(g, 16, { ...none, jump: true }, null);
  assert.notEqual(p.y, y, "a little over capacity, you can still jump");
  p.y = y;
  p.x = 5;
  p.t = p.dur = 0;
  p.hangUntil = 0;
  for (let k = 0; k < 120; k++) step(g, 16, none, null);
  g.carried = Math.floor(g.stats.capacity * 1.5);
  const y2 = p.y;
  step(g, 16, { ...none, jump: true }, null);
  assert.equal(p.y, y2, "overloaded: too heavy to jump");
  g.carried = 0;
  step(g, 16, { ...none, jump: true }, null);
  assert.notEqual(p.y, y, "light again, you can jump");
}
console.log("encumbrance ok");
{
  const sheet = characterSheet(stats);
  assert.ok(sheet.find((r) => r.slot === "satchel")?.rows.some((r) => r.label === "Carries"), "sheet lists every slot's stats");
}
console.log("character ok");
{
  const pile = { copper: 30, gold: 8, mithral: 5 };
  assert.deepEqual(fillUpTo(pile, ["mithral", "gold", "copper"], 10), { mithral: 5, gold: 5 }, "rarest first, up to the room");
  assert.deepEqual(fillUpTo(pile, ["mithral", "gold", "copper"], 0), {}, "no room, take nothing");
  assert.deepEqual(fillUpTo(pile, ["mithral", "gold", "copper"], 999), pile, "plenty of room, take it all");

  const g = newGame(-1);
  g.carried = g.stats.capacity;
  assert.equal(burden(g), 0, "full but not over: no burden");
  g.carried = g.stats.capacity + Math.round((g.stats.capacity * (g.overload - 1)) / 2);
  assert.ok(Math.abs(burden(g) - 0.5) < 0.05, "halfway into the overload");
  g.carried = g.stats.capacity * 10;
  assert.equal(burden(g), 1, "burden tops out at the hard cap");
}
console.log("loot pile ok");
{
  const g = newGame(-1);
  const p = g.player;
  g.riding = true;
  const hp = p.hp;
  g.traps = [{ i: p.y * g.W + p.x, key: "spikes", phase: 0, armedAt: 0, sprung: false, fireAt: 0, firedAt: -1e9, hitCycle: -1, target: -1 }];
  step(g, 16, none, null);
  assert.equal(p.hp, hp, "once you pull the lift lever, nothing down there can hurt you");
}
console.log("lift ok");
{
  const open = ["############", "#..........#", "#..........#", "#..........#", "#..........#", "#0000000000#", "############"];
  const fresh = () => {
    const g = newGame(-1, open, 4);
    g.monsters = [];
    g.nextSpawn = 1e12;
    g.player.x = 5;
    return g;
  };
  const walkRight = (g: Game) => {
    g.player.nextSwing = g.now + 99999;
    step(g, 16, { ...none, right: true }, null);
    return g.player.x;
  };

  const g1 = fresh();
  addMonster(g1, 1, 5, 4);
  assert.equal(walkRight(g1), 6, "a monster on your own tile doesn't pin you");

  const g2 = fresh();
  addMonster(g2, 1, 6, 4);
  assert.equal(walkRight(g2), 5, "a monster in the way blocks you while your swing recovers");

  const g3 = fresh();
  addMonster(g3, 1, 6, 4).stunUntil = g3.now + 1000;
  assert.equal(walkRight(g3), 6, "you can slip past a staggered monster");
}
console.log("movement ok");
