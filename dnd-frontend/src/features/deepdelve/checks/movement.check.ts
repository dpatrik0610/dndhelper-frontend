// Self-check: bunx esbuild src/features/deepdelve/checks/movement.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { at, newGame, none, run, stats } from "@features/deepdelve/checks/gameFixture";
import { step } from "@features/deepdelve/engine/clock";
import { playerPos } from "@features/deepdelve/engine/coordinates";
import { OPEN, STONE } from "@features/deepdelve/engine/tiles";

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

let g = newGame(-1, ledge, 4);

assert.equal(run(g, 1500, { right: true }), 4, "walking into a ledge never lifts you up");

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

const hopper = newGame(
  -1,
  ["############", "#..........#", "#..........#", "#..........#", "#..........#", "#0000000000#", "############"],
  4,
);

hopper.monsters = [];

hopper.nextSpawn = 1e12;

hopper.stats = { ...stats, setBonus: 8 };

assert.equal(run(hopper, 400, { jump: true }), 2, "Featherlight jumps two blocks high");

const plain = newGame(
  -1,
  ["############", "#..........#", "#..........#", "#..........#", "#..........#", "#0000000000#", "############"],
  4,
);

plain.monsters = [];

plain.nextSpawn = 1e12;

assert.equal(run(plain, 400, { jump: true }), 3, "everyone else jumps one");

{
  const combo = newGame(-1, ledge, 4);
  combo.map[at(5, 2)] = STONE;
  const p = combo.player;
  step(combo, 16, { ...none, jump: true, dash: true }, null);
  assert.deepEqual([p.x, p.y, p.nextDash], [3, 3, 0], "pressing both starts the jump before spending the dash");
  run(combo, 200, { dash: true });
  assert.deepEqual([p.x, p.y], [4, 3], "jump dash travels horizontally and stops at the wall");
  assert.ok(p.nextDash > combo.now, "jump dash uses the regular cooldown");
  run(combo, 500);
  assert.equal(p.y, 4, "gravity resumes after the jump dash");
}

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
  assert.ok(
    ys.slice(0, top).every((y, i) => i === 0 || y <= ys[i - 1]) &&
      ys.slice(top).every((y, i, a) => i === 0 || y >= a[i - 1]),
    "it rises, then falls, without wobbling",
  );
}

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
