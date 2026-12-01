// Self-check: bunx esbuild src/features/deepdelve/checks/pick.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { at, newGame, none, run, stats } from "@features/deepdelve/checks/gameFixture";
import { addMonster } from "@features/deepdelve/engine/actors";
import { step } from "@features/deepdelve/engine/clock";
import { pickSwing } from "@features/deepdelve/render/dwarf";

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
  const foes = [
    [5, 2],
    [4, 2],
    [3, 2],
    [5, 1],
    [6, 2],
  ].map(([x, y]) => {
    const m = addMonster(hall, 1, x, y);
    m.hp = m.maxHp = 100;
    m.nextMove = m.nextHit = Infinity;
    return m;
  });
  step(hall, 16, none, { x: 5.5, y: 2.5 });
  assert.deepEqual(
    foes.map((m) => m.hp),
    pickaxe >= 8 ? [90, 94, 94, 100, 100] : [90, 100, 100, 100, 100],
  );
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
  assert.ok(
    Math.abs(p.hp - (50 + (elite ? hall.now * 0.002 : 0))) < 1e-8,
    "the two elite sets regenerate health without a torch",
  );
  p.hp = 100;
  hall.traps = [
    {
      i: at(p.x, p.y),
      key: "magma",
      phase: 0,
      armedAt: 0,
      sprung: false,
      fireAt: 0,
      firedAt: -1e9,
      hitCycle: -1,
      target: -1,
    },
  ];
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
  assert.equal(
    m.hp,
    100 - stats.power * (setBonus === 10 ? 4 : 2),
    "Adamantine doubles dash damage and Starmetal always crits",
  );
  assert.ok(m.stunUntil > hall.now && Math.abs(m.x - m.fromX) === 2, "both sets stagger and knock back dash targets");
}

console.log("pick ok");
