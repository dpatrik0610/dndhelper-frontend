// Self-check: bunx esbuild src/features/deepdelve/checks/lighting.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { at, newGame, none, rows, run, W } from "@features/deepdelve/checks/gameFixture";
import { gearAuraTier } from "@features/deepdelve/domain/gear";
import { step } from "@features/deepdelve/engine/clock";
import { showLoot } from "@features/deepdelve/engine/feedback";
import { takePending } from "@features/deepdelve/engine/journal";
import {
  inTorchlight,
  lightRadius,
  placeTorch,
  TORCH_LIGHT,
  torchlightAt,
  torchRestLeft,
} from "@features/deepdelve/engine/lighting";
import { loadTrip } from "@features/deepdelve/engine/session";
import { OPEN } from "@features/deepdelve/engine/tiles";

assert.equal(gearAuraTier(0), undefined, "mixed gear has no set bonus");
assert.equal(gearAuraTier(5), undefined, "Darksteel has no set aura");
for (const tier of [6, 7, 8, 9, 10]) {
  assert.equal(gearAuraTier(tier), tier, "every high-tier set bonus has an aura");
}

{
  const g = newGame(-1);
  g.oreNames = ["Copper", "Tin"];
  g.oreColors = ["#c8743a", "#aaaaaa"];
  g.texts = [];
  showLoot(g, W + 2, [
    { index: 1, n: 4 },
    { index: 0, n: 12000 },
  ]);
  assert.deepEqual(
    g.texts.map((t) => t.text),
    ["+12K Copper", "+4 Tin"],
  );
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

  const tripMap = rows.map((row, y) => (y === 5 ? `${row.slice(0, 9)}.${row.slice(10)}` : row)).join("");
  loadTrip(
    g,
    {
      depth: 1,
      map: tripMap,
      ladders: [],
      torches: [],
      holyTorches: [torchCell],
      satchel: {},
      trader: null,
      motherlode: null,
      wares: null,
    },
    g.now,
  );
  assert.ok(g.holyTorches.has(torchCell) && g.torches.has(torchCell), "holy torches survive a trip reload");
  assert.equal(g.seen[at(1, 5)], 1, "reloaded holy torches reveal the full radius");
}

console.log("torch healing ok");
