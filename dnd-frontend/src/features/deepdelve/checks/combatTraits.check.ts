// Self-check: bunx esbuild src/features/deepdelve/checks/combatTraits.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { at, foe, newGame, none, run, stats, W, testTrip } from "@features/deepdelve/checks/gameFixture";
import { addMonster } from "@features/deepdelve/engine/actors";
import { step } from "@features/deepdelve/engine/clock";
import { strikable } from "@features/deepdelve/engine/combat";
import {
  CUBE_KIND,
  DUERGAR_KIND,
  NECROTIC_AURA_TICK_MS,
  occupies,
  SALAMANDER_KIND,
  SKELETON_KIND,
  XORN_KIND,
} from "@features/deepdelve/engine/monsterKinds";
import { castBolt } from "@features/deepdelve/engine/projectiles";
import { loadTrip } from "@features/deepdelve/engine/session";
import { rarify } from "@features/deepdelve/engine/spawning";
import { minSwings, OPEN, ORE0, STONE } from "@features/deepdelve/engine/tiles";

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

assert.ok(
  halves.every((m) => m.gen === 1 && m.hp === 9393 && m.dmg > 0),
  "into halves that still bite",
);

assert.equal(goo.pending.kills, 1, "only the parent cube pays out loot");

assert.ok(!halves.some((m) => m.x === goo.player.x), "the halves never land on the dwarf");

const half = halves.find((m) => m.x === 5);

assert.ok(half);

half.hp = 1;

goo.player.nextSwing = 0;

run(goo, 20, { attack: true });

const cubelets = goo.monsters.filter((m) => m.gen === 2);

assert.equal(cubelets.length, 2, "a half splits into two tiny cubelets");

assert.ok(
  cubelets.every((m) => m.hp === 1174 && m.dmg === 0),
  "a Cinderite pick can clear each harmless cubelet in one swing",
);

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

assert.equal(xorn.maxHp, 260, "the Xorn has double health");

const xornHp = xorn.hp;

run(xornHall, 20, { attack: true });

assert.equal(xorn.hp, xornHp - 15, "stone hide blocks 25 percent of a plain hit");

xornHall.firebolt = true;

assert.ok(castBolt(xornHall, { x: 5.5, y: 1.6 }));

run(xornHall, 200);

assert.equal(xorn.hp, xornHp - 15 - 30, "fire resistance halves Firebolt damage");

xornHall.stats.critZone = 1;

xornHall.player.nextSwing = 0;

run(xornHall, 20, { attack: true });

assert.equal(xorn.hp, xornHp - 15 - 30 - 40, "a crit bypasses stone hide");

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

assert.ok(
  minSwings(STONE, 2, 1) === 2 && minSwings(STONE, 4, 3) === 2,
  "two tiers over the depth still needs the full count",
);

assert.ok(minSwings(STONE, 3, 1) === 1 && minSwings(ORE0, 5, 1) === 2, "a far stronger pick shaves a swing off");

assert.ok(minSwings(ORE0, 9, 1) === 2, "but ore never drops to one");

console.log("tough ok");

const forge = newGame(-1, ["############", "#..........#", "#..........#", "#AAAAAAAAAA#", "############"]);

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
  const map = ["#".repeat(width), `#${".".repeat(width - 2)}#`, `#${".".repeat(width - 2)}#`, "#".repeat(width)].join(
    "",
  );
  const hall = newGame(-1);
  loadTrip(hall, { ...testTrip(), w: width, map }, 0);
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
  assert.ok(
    hall.monsters.some((m) => m.kind === 7),
    "other species still spawn",
  );
  undead.hp = 0;
  rollSpawn(0.2);
  assert.equal(
    hall.monsters.filter((m) => m.kind === DUERGAR_KIND && m.hp > 0 && !m.rare).length,
    2,
    "raider packs resume afterward",
  );
  rollSpawn(0.05);
  assert.ok(!hall.monsters.some((m) => m.rare && m.hp > 0), "an undead duergar can't join living raiders");
  hall.monsters = [];
  rollSpawn(0.9, [0.5, 0.9, 0.9, 0, 0]);
  assert.ok(
    hall.monsters.some((m) => m.kind === SALAMANDER_KIND && m.wormBody),
    "a rare salamander can spawn as a Magma Worm",
  );
}

{
  const hall = newGame(-1);
  hall.stats = { ...hall.stats, armor: 0.5 };
  const undead = rarify(hall, addMonster(hall, DUERGAR_KIND, hall.player.x + 1, hall.player.y), true);
  undead.hp = 10;
  undead.dmg = 10;
  undead.nextMove = Infinity;
  undead.windupUntil = hall.now + 1;
  step(hall, 16, none, null);
  assert.equal(hall.player.hp, hall.stats.maxHp - 5);
  assert.equal(undead.hp, 10, "melee deals damage without life steal");

  undead.nextHit = Infinity;
  hall.player.hp = hall.stats.maxHp;
  const placeUndead = (distance: number) => {
    undead.x = undead.fromX = hall.player.x + distance;
  };
  const tick = (ms = NECROTIC_AURA_TICK_MS) => step(hall, ms, none, null);
  placeUndead(3);
  tick();
  assert.equal(hall.player.hp, hall.stats.maxHp, "the aura cannot drain outside its radius");
  placeUndead(2);
  tick(NECROTIC_AURA_TICK_MS - 1);
  assert.equal(hall.player.hp, hall.stats.maxHp, "entering the aura gives time to retreat");
  const wall = at(hall.player.x + 1, hall.player.y);
  hall.map[wall] = STONE;
  tick();
  assert.equal(hall.player.hp, hall.stats.maxHp, "solid rock blocks the aura");
  hall.map[wall] = OPEN;
  tick(NECROTIC_AURA_TICK_MS - 1);
  assert.equal(hall.player.hp, hall.stats.maxHp, "breaking line of sight resets the drain");
  tick(1);
  assert.equal(hall.player.hp, hall.stats.maxHp - 2, "the aura drains beyond melee reach");
  assert.equal(undead.hp, 11, "life steal uses damage after armor");
  hall.player.invulnUntil = hall.now + NECROTIC_AURA_TICK_MS + 1;
  tick();
  assert.equal(hall.player.hp, hall.stats.maxHp - 2, "dash invulnerability avoids the drain");
  assert.equal(undead.hp, 11, "a dodged pulse heals nothing");
  hall.player.invulnUntil = 0;
  undead.hp = undead.maxHp - 0.5;
  tick();
  assert.equal(undead.hp, undead.maxHp, "life steal cannot overheal");
  undead.hp = 10;
  hall.player.hp = 1;
  tick();
  assert.equal(hall.player.hp, 0, "the aura can be lethal");
  assert.equal(undead.hp, 10.5, "life steal excludes overkill damage");
}

{
  const hall = newGame(-1, ["############", "#..........#", "#..........#", "############"]);
  hall.player.x = hall.player.fromX = 8;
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
  assert.ok(
    hall.monsters.every((m) => m.hp === m.maxHp),
    "regular torchlight harms nothing",
  );
  hall.holyTorches.add(first);
  const exposed = [skeleton, zombie, undead];
  step(hall, 1000, none, null);
  for (const m of exposed) assert.ok(Math.abs(m.hp / m.maxHp - 0.92) < 1e-9, "one second burns 8% of max HP");
  assert.equal(outside.hp, outside.maxHp, "holy damage stops at the light radius");
  assert.equal(rat.hp, rat.maxHp, "holy light spares living enemies");
  hall.holyTorches.add(second);
  step(hall, 1000, none, null);
  for (const m of exposed)
    assert.ok(Math.abs(m.hp / m.maxHp - 0.84) < 1e-9, "overlapping torches burn at the same rate");
  skeleton.hp = undead.hp = 1;
  step(hall, 1000, none, null);
  assert.ok(skeleton.revived && skeleton.hp > 0, "holy damage honors the skeleton's one revive");
  assert.equal(hall.pending.feats.kill6, 1, "a holy torch kill counts toward duergar kills");
  skeleton.hp = 1;
  step(hall, 1000, none, null);
  assert.ok(!hall.monsters.includes(skeleton), "holy damage can finish a revived skeleton");
}

console.log("undead duergar and holy torch combat ok");
