// Self-check: bunx esbuild src/features/deepdelve/checks/session.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { ORE_ART } from "@features/deepdelve/art/terrain";
import { at, newGame, none, rows, run } from "@features/deepdelve/checks/gameFixture";
import { addMonster } from "@features/deepdelve/engine/actors";
import { CAMP, stationAt } from "@features/deepdelve/engine/camp";
import { step } from "@features/deepdelve/engine/clock";
import { playerPos } from "@features/deepdelve/engine/coordinates";
import { takePending } from "@features/deepdelve/engine/journal";
import type { Game } from "@features/deepdelve/engine/model";
import { hardCap } from "@features/deepdelve/engine/playerMotion";
import { loadTrip } from "@features/deepdelve/engine/session";
import { OPEN, ORE0, T } from "@features/deepdelve/engine/tiles";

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
  assert.ok(
    chips.some((q) => q.color === ORE_ART[0].color),
    "copper chips use their ore color",
  );
  assert.ok(
    platinum.parts.some((q) => q.pickup && q.color === ORE_ART[7].color),
    "platinum chips use their ore color",
  );
  assert.ok(
    breakOre(0, true).parts.every((q) => !q.pickup),
    "a full satchel only shows debris",
  );
  const chip = chips[0];
  run(copper, chip.life - 35, { left: true });
  const pos = playerPos(copper);
  assert.ok(
    pos.x < 3 && chip.life > 0 && Math.hypot(chip.x - (pos.x + 0.5) * T, chip.y - pos.y * T) < 6,
    "the chip closes in on the player after they move",
  );
  run(copper, 200);
  assert.ok(
    copper.parts.every((q) => !q.pickup),
    "the chips disappear on arrival",
  );
}

const reload = newGame(-1);

import { saved } from "@features/deepdelve/checks/gameFixture";

loadTrip(reload, { ...saved, hp: 7, pos: at(5, 2) }, 0);

assert.deepEqual(
  [reload.player.x, reload.player.y, reload.player.hp],
  [5, 2, 7],
  "a reload puts you back where you were, as hurt as you were",
);

assert.equal(takePending(reload), null, "nothing to save right after a restore");

reload.player.hp = 5;

assert.deepEqual([takePending(reload)?.hp, takePending(reload)], [5, null], "a hit is saved once");

loadTrip(reload, { ...saved, hp: 99, pos: at(0, 0) }, 0);

assert.deepEqual(
  [reload.player.x, reload.player.y, reload.player.hp],
  [3, 2, 20],
  "a saved spot inside rock falls back to the lift, hp caps at max",
);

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

g = newGame(-1);

g.nextSpawn = 1e12;

run(g, 61_000);

assert.ok(g.asleep, "a minute without input and he naps");

{
  const open = [
    "############",
    "#..........#",
    "#..........#",
    "#..........#",
    "#..........#",
    "#0000000000#",
    "############",
  ];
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
