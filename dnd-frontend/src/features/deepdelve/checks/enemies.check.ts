// Self-check: bunx esbuild src/features/deepdelve/checks/enemies.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { enemyPose, wormFrame } from "@features/deepdelve/art/enemyAnimation";
import { at, foe, newGame, none, reachedYou, rows, run, W, testTrip } from "@features/deepdelve/checks/gameFixture";
import { addMonster } from "@features/deepdelve/engine/actors";
import { BOMB_SELF_DMG, bombKey, stepWard, WARD_RADIUS } from "@features/deepdelve/engine/charges";
import { step } from "@features/deepdelve/engine/clock";
import { SHOCK_FUSE_MS } from "@features/deepdelve/engine/mining";
import type { Game } from "@features/deepdelve/engine/model";
import {
  ELEMENTAL_KIND,
  GRAB_MS,
  GRAB_NEED,
  isZombie,
  MIMIC_KIND,
  occupies,
  ROT_RANGE,
  SKELETON_KIND,
  WYRM_KIND,
} from "@features/deepdelve/engine/monsterKinds";
import { effects, setBlessings, WARD_SET } from "@features/deepdelve/engine/playerEffects";
import { castBolt } from "@features/deepdelve/engine/projectiles";
import { loadTrip } from "@features/deepdelve/engine/session";
import { rarify } from "@features/deepdelve/engine/spawning";
import { MIMIC, OPEN, ORE0, T } from "@features/deepdelve/engine/tiles";

{
  const game = newGame(-1);
  const enemy = foe(game, SKELETON_KIND, 5, 2);
  Object.assign(enemy, { t: 15, dur: 100 });
  assert.equal(enemyPose(enemy, 500, 500, false), 1);
  enemy.t = 35;
  assert.equal(enemyPose(enemy, 500, 500, false), 2);
  assert.equal(enemyPose(enemy, 500, 500, true), 0);
  enemy.throwAt = 600;
  assert.equal(enemyPose(enemy, 500, 500, true), 3);
  assert.equal(wormFrame(110, 0, false), 1);
  assert.equal(wormFrame(110, 0, true), 0);
}

{
  const gr = newGame(-1);
  gr.monsters = [];
  const chest = foe(gr, MIMIC_KIND, gr.player.x + 1, gr.player.y);
  for (let t = 0; t < 4000 && !gr.grab; t += 1000 / 60) step(gr, 1000 / 60, none, null);
  assert.ok(gr.grab?.m === chest, "a mimic grapples you when it bites");
  assert.ok(
    effects(gr).some((effect) => effect.key === "grab" && effect.left > 0),
    "the HUD can show time left to escape",
  );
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
  assert.ok(
    !effects(hall).some(({ key }) => key === "christmas"),
    "the blessing expires even if the game clock was paused",
  );
  hall.map[at(4, 2)] = ORE0;
  hall.player.nextSwing = 0;
  run(hall, 2700, {}, { x: 4.5, y: 2.5 });
  assert.equal(hall.carried, 3, "the ore bonus expires with the blessing");
}

{
  const field = [
    "############",
    "#......0000#",
    "#......0000#",
    ...Array.from({ length: 15 }, (_, y) => (y === 6 ? "#.000000000#" : "#0000000000#")),
    "############",
  ];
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
  assert.ok(
    boom.impacts.some((fx) => fx.style === "bomb" && fx.x === 24 && fx.y === 152),
    "the shockwave starts at the fuse",
  );
  run(boom, 650);
  assert.ok(!boom.impacts.some((fx) => fx.style === "bomb"), "the shockwave expires during normal play");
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
  const shock = quiet(
    newGame(
      -1,
      rows.map((r, y) => (y === 2 ? "#......A000#" : r)),
    ),
  );
  shock.shockOre = 0;
  run(shock, 4000, { right: true });
  run(shock, SHOCK_FUSE_MS + 50);
  assert.ok(shock.map[at(7, 2)] === OPEN && shock.charges.length === 0, "hizagkuur broken by the pick goes off");
  assert.ok(shock.player.hp < 20, "standing next to it when it goes off hurts");

  const glowing = quiet(
    newGame(
      -1,
      rows.map((r, y) => (y === 3 ? "#000A000000#" : r)),
    ),
  );
  glowing.glowOre = 0;
  run(glowing, 1100);
  assert.ok(glowing.player.hp < 20, "byeshk next to you radiates through the rock");
  const far = quiet(newGame(-1));
  far.glowOre = 0;
  run(far, 1100);
  assert.equal(far.player.hp, 20, "byeshk four tiles off is harmless");

  const field = [
    "############",
    "#......0000#",
    "#......0000#",
    ...Array.from({ length: 15 }, (_, y) => (y === 6 ? "#.000000000#" : "#0000A00000#")),
    "############",
  ];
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
  ward.monsters = [far];
  stepWard(ward);
  assert.equal(ward.impacts.length, 0, "the ward stays quiet with no targets in range");
  ward.monsters = [near, far];
  const [nearHp, farHp] = [near.hp, far.hp];
  run(ward, 50);
  assert.ok(near.hp < nearHp, "the Byeshk ward bites a monster two blocks away");
  assert.equal(far.hp, farHp, "monsters outside the ward are untouched");
  const pulse = ward.impacts.find((fx) => fx.style === "byeshkPulse");
  assert.ok(pulse, "damage triggers a visible ward pulse");
  assert.deepEqual([pulse.x, pulse.y, pulse.radius], [3.5 * T, 2 * T, WARD_RADIUS * T]);
  assert.equal(ward.impacts.filter((fx) => fx.style === "byeshkPulse").length, 1, "the pulse follows the damage cooldown");
  const shielded = newGame(
    -1,
    rows.map((r, y) => (y === 3 ? "#000A000000#" : r)),
  );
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
  assert.ok(
    lair.impacts.some((fx) => fx.style === "wyrm" && fx.radius === 57),
    "the Wyrm defeat has a distinct burst",
  );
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
  const map = [
    "#".repeat(width),
    `#${".".repeat(width - 2)}#`,
    `#...&${".".repeat(width - 6)}#`,
    "#".repeat(width),
  ].join("");
  const den = newGame(-1);
  loadTrip(den, { ...testTrip(), w: width, map, wyrm: 2 * width + 24 }, 0);
  den.traps = [
    {
      i: 2 * width + 3,
      key: "bones",
      phase: 0,
      armedAt: 0,
      sprung: false,
      fireAt: 0,
      firedAt: 0,
      hitCycle: -1,
      target: -1,
    },
  ];
  den.startedAt = -20_000;
  den.nextSpawn = 0;
  const [wyrm] = den.monsters;
  run(den, 20, {}, { x: 4.5, y: 2.5 });
  assert.ok(!wyrm.awake, "the spawn lock starts before the wyrm wakes");
  assert.deepEqual(
    den.monsters.map((m) => m.kind),
    [WYRM_KIND],
    "a live wyrm keeps regular enemies off the floor",
  );
  assert.equal(den.map[2 * width + 4], MIMIC, "the mimic stays in its chest");
  assert.equal(den.traps[0].sprung, false, "the bone rattle stays armed");

  den.player.x = den.player.fromX = 23;
  wyrm.hp = 1;
  run(den, 20, {}, { x: 24.5, y: 2.5 });
  assert.ok(den.pending.wyrm, "the wyrm was defeated");
  den.nextSpawn = 0;
  run(den, 20);
  assert.ok(
    den.monsters.some((m) => m.kind === 1),
    "regular spawns resume once the wyrm falls",
  );

  den.player.x = den.player.fromX = 3;
  den.player.nextSwing = 0;
  run(den, 20, {}, { x: 4.5, y: 2.5 });
  assert.ok(
    den.monsters.some((m) => m.kind === MIMIC_KIND),
    "the mimic can wake after the wyrm falls",
  );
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
  assert.ok(
    hall.player.hp < hp && hall.player.burnUntil > hall.now,
    "a fire elemental's breath burns you from 3 tiles off",
  );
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
  const map = Array.from({ length: 30 }, (_, y) => (y < 4 ? `#${".".repeat(18)}#` : "#".repeat(20))).join("");
  loadTrip(
    wide,
    { depth: 1, map, w: 20, ladders: [], torches: [], satchel: {}, trader: null, motherlode: null, wares: null },
    wide.now,
  );
  assert.equal(wide.W, 20, "a trip brings its own map width");
  assert.equal(wide.H, 30, "and the height follows from the map");
  assert.equal(wide.seen.length, 600, "fog of war covers the whole bigger map");
}

{
  const yard = newGame(-1, [
    "############",
    "#..........#",
    "#..........#",
    "#..........#",
    "#0000000000#",
    "############",
  ]);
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
  assert.ok(
    chipped.length > 0 && chipped.every(([i]) => yard.map[i] !== OPEN),
    "its bomb chips the rock where it lands without breaking any",
  );
  assert.ok(bones.nextThrow - yard.now > 3000, "and it waits a long while before the next one");
}

console.log("mine.check ok");
