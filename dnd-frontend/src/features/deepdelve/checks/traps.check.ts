// Self-check: bunx esbuild src/features/deepdelve/checks/traps.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { at, newGame, none, run } from "@features/deepdelve/checks/gameFixture";
import { addMonster } from "@features/deepdelve/engine/actors";
import { step } from "@features/deepdelve/engine/clock";
import { strikable } from "@features/deepdelve/engine/combat";
import type { Game } from "@features/deepdelve/engine/model";
import { ELEMENTAL_KIND } from "@features/deepdelve/engine/monsterKinds";
import { effects } from "@features/deepdelve/engine/playerEffects";
import { OPEN, STONE } from "@features/deepdelve/engine/tiles";
import { placeTraps } from "@features/deepdelve/engine/traps";
import { trapBasePose } from "@features/deepdelve/render/traps/poses";

{
  const TW = 40;
  const map = new Uint8Array(TW * 10).fill(STONE);
  for (let y = 2; y <= 7; y += 5) for (let x = 1; x < TW - 1; x++) map[y * TW + x] = OPEN;
  const fake = (depth: number) => ({ W: TW, map, liftX: 3, trader: -1, depth }) as unknown as Game;
  assert.equal(placeTraps(fake(1), "seed").length, 0, "no traps at depth 1");
  const two = placeTraps(fake(2), "seed");
  assert.ok(two.length > 0 && two.every((t) => t.key === "spikes"), "depth 2 brings spike plates");
  assert.deepEqual(placeTraps(fake(2), "seed"), two, "same map, same traps");
  assert.ok(
    two.every((t) => t.i % TW > 11 && map[t.i + TW] !== OPEN),
    "on a floor, away from the lift",
  );
  const deep = placeTraps(fake(10), "seed");
  assert.ok(new Set(deep.map((t) => t.key)).size >= 3, "the deep mixes old traps with new");

  const g = newGame(-1);
  const p = g.player;
  g.traps = [
    {
      i: p.y * g.W + p.x,
      key: "spikes",
      phase: 0,
      armedAt: 0,
      sprung: false,
      fireAt: 0,
      firedAt: -1e9,
      hitCycle: -1,
      target: -1,
    },
  ];
  const before = p.hp;
  assert.equal(trapBasePose(g.traps[0], g.now), 0);
  step(g, 16, none, null);
  assert.ok(p.hp < before, "a spike plate jabs");
  assert.equal(trapBasePose(g.traps[0], g.now), 2);
  assert.equal(trapBasePose(g.traps[0], g.now + 200), 1);
  assert.equal(trapBasePose(g.traps[0], g.now + 600), 3);
  assert.equal(trapBasePose(g.traps[0], g.traps[0].armedAt), 0);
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
  g.traps = [
    {
      i: at(4, 2),
      key: "frost",
      phase: 0,
      armedAt: 0,
      sprung: false,
      fireAt: 0,
      firedAt: -1e9,
      hitCycle: -1,
      target: -1,
    },
  ];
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
