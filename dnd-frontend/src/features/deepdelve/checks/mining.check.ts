// Self-check: bunx esbuild src/features/deepdelve/checks/mining.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { at, foe, newGame, run, stats, testTrip, W } from "@features/deepdelve/checks/gameFixture";
import { boltHit } from "@features/deepdelve/domain/progression";
import { dreamsFor, engraving, PAGES, SEALS, wickLines } from "@features/deepdelve/domain/story";
import { stationAt } from "@features/deepdelve/engine/camp";
import { stepFuses } from "@features/deepdelve/engine/charges";
import { hitCell, stepVeinCrawls } from "@features/deepdelve/engine/mining";
import { MIMIC_KIND } from "@features/deepdelve/engine/monsterKinds";
import { drinkPotion } from "@features/deepdelve/engine/playerEffects";
import { castBolt, castDragonFireball, stepBolts } from "@features/deepdelve/engine/projectiles";
import { loadTrip } from "@features/deepdelve/engine/session";
import { GEODE, isGeode, OPEN, ORE0, STONE } from "@features/deepdelve/engine/tiles";

{
  const forwardDragon = newGame(9);
  forwardDragon.petActor!.px = 5;
  forwardDragon.petActor!.face = -1;
  assert.ok(castDragonFireball(forwardDragon), "the pet ability fires on X without a mouse aim");
  assert.equal(
    forwardDragon.bolts[0].target?.x,
    0.5,
    "an un-aimed fireball travels forward in the dragon's facing direction",
  );
}

{
  assert.equal(castDragonFireball(newGame(-1), { x: 6.5, y: 3.5 }), false, "the pet ability requires the Baby Dragon");
  const field = [
    "############",
    "#..........#",
    "#..........#",
    "#..........#",
    "#..........#",
    "#..........#",
    "#..........#",
    "############",
  ];
  const dragon = newGame(9, field);
  dragon.map[at(1, 7)] = STONE;
  dragon.map[at(6, 1)] = ORE0;
  dragon.map[at(0, 7)] = STONE;
  assert.ok(castDragonFireball(dragon, { x: 6.5, y: 3.5 }), "X launches the dragon's cursor-aimed fireball");
  assert.equal(dragon.nextDragonFireball - dragon.now, 60_000, "the fireball cooldown lasts one minute");
  assert.equal(dragon.bolts[0].dragon, true);
  assert.ok(dragon.bolts[0].origin, "the projectile retains its mouth position for the breath animation");
  assert.equal(castDragonFireball(dragon, { x: 6.5, y: 3.5 }), false, "the pet ability observes its cooldown");
  dragon.bolts[0].life = 0;
  stepBolts(dragon, 16);
  assert.equal(dragon.map[at(1, 7)], OPEN, "the blast mines stone within seven tiles");
  assert.equal(dragon.map[at(6, 1)], OPEN, "the blast mines ore within seven tiles");
  assert.equal(dragon.map[at(0, 7)], STONE, "the blast keeps a round seven-tile boundary");
  assert.deepEqual(dragon.pending.dragonFireballs, [{ i: at(6, 3), after: 0 }]);
}

{
  const field = ["############", "#..........#", "#..........#", "#0NOPQRST00#", "############"];
  const blast = newGame(-1, field);
  blast.oreBombHits = Array.from({ length: 20 }, (_, i) => (i < 14 ? 1 : 3));
  blast.oreColors = Array.from({ length: 20 }, () => "#c8743a");
  const detonate = () => {
    blast.player.invulnUntil = Infinity;
    blast.fuses.push({ i: at(4, 2), at: blast.now });
    stepFuses(blast);
  };
  detonate();
  assert.equal(blast.map[at(1, 3)], OPEN, "stone still breaks on the first blast");
  assert.equal(blast.map[at(2, 3)], OPEN, "tier 7 ore still breaks on the first blast");
  for (let x = 3; x <= 8; x++) assert.equal(blast.map[at(x, 3)], ORE0 + x + 11);
  loadTrip(
    blast,
    {
      ...testTrip(field),
      map: String.fromCharCode(...blast.map),
      oreBlasts: Object.fromEntries(blast.oreBlasts),
    },
    blast.now,
  );
  detonate();
  for (let x = 3; x <= 8; x++) {
    assert.equal(blast.map[at(x, 3)], ORE0 + x + 11, "two blasts leave tier 8–10 ore intact");
    assert.equal(blast.oreBlasts.get(at(x, 3)), 2, "blast progress persists across a reload");
  }
  blast.stats = { ...stats, critZone: 0 };
  blast.oreHp[14] = 9;
  for (let n = 0; n < 3; n++) {
    hitCell(blast, 3, 3);
    if (n < 2) assert.equal(blast.map[at(3, 3)], ORE0 + 14, "blast progress does not affect pickaxe hardness");
    blast.now += stats.swingMs;
  }
  assert.equal(blast.map[at(3, 3)], OPEN, "a pickaxe still breaks the vein normally");
  detonate();
  for (let x = 4; x <= 8; x++) assert.equal(blast.map[at(x, 3)], OPEN, "the third blast shatters the ore");
  assert.equal(blast.oreBlasts.size, 0, "shattered and mined veins lose their blast counters");
}

{
  const field = ["############", "#..........#", "#..........#", "#...P0.....#", "#...00.....#", "############"];
  const mine = newGame(-1, field);
  mine.stats = { ...stats, critZone: 0 };
  mine.crawlOre = 15;
  mine.oreHp[15] = 9;
  mine.oreColors[15] = "#45d08f";
  const from = at(4, 3);
  const to = at(4, 4);
  mine.oreBlasts.set(from, 1);
  hitCell(mine, 4, 3);
  assert.equal(mine.veinCrawls.size, 0);
  mine.now += stats.swingMs;
  hitCell(mine, 4, 3);
  assert.equal(mine.veinCrawls.get(from)?.to, to, "half-health Arandur warns before it moves");
  assert.equal(mine.map[from], ORE0 + 15);
  mine.now += 300;
  stepVeinCrawls(mine);
  assert.equal(mine.map[from], STONE);
  assert.equal(mine.map[to], ORE0 + 15);
  assert.equal(mine.oreBlasts.get(to), 1, "the blast counter moves with the ore");
  assert.equal(mine.dmg.get(to)?.d, 6, "the vein carries its cracks");
  assert.deepEqual(mine.pending.breaks, [{ i: from, s: 2, c: 0, crawlTo: to }]);
  mine.now += stats.swingMs;
  hitCell(mine, 4, 4);
  assert.equal(mine.map[to], OPEN, "the remaining swing breaks the vein in its new spot");
  assert.deepEqual(mine.pending.breaks[1], { i: to, s: 3, c: 0 });

  loadTrip(mine, { ...testTrip(field), crawledVeins: [from] }, mine.now);
  for (let n = 0; n < 2; n++) {
    mine.now += stats.swingMs;
    hitCell(mine, 4, 3);
  }
  assert.equal(mine.veinCrawls.size, 0, "an already moved vein stays put after loading a saved trip");
}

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
  assert.ok(
    fb.impacts.some((fx) => fx.style === (setBonus === 10 ? "singularity" : "fireball")),
    "the cosmic blast changes the impact visual",
  );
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

assert.ok(
  drinkPotion(sip) && sip.player.hp === sip.stats.maxHp && sip.greater === 0 && sip.pending.drankGreater === 1,
  "with no draughts left, Q falls back to a greater potion, which heals fully",
);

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

import { cave } from "@features/deepdelve/checks/gameFixture";

const rich = newGame(-1, cave);

rich.monsters = [];

rich.nextSpawn = 1e12;

rich.stats = { ...rich.stats, critZone: 0 };

run(rich, 14_000, {}, { x: 4.5, y: 1.5 });

assert.equal(rich.map[W + 4], OPEN, "a saved single-block geode still shatters");

assert.ok(
  rich.pending.breaks.some((b) => b.i === W + 4),
  "and is reported for its loot",
);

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
  assert.deepEqual(
    geode.map,
    initial.map((cell) => (isGeode(cell) ? OPEN : cell)),
    "the whole geode opens together",
  );
  assert.deepEqual(
    geode.pending.breaks,
    [{ i: at(7, 6), s: 20, c: 0 }],
    "one break reports the exposed finishing face",
  );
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
