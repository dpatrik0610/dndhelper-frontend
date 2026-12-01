// Self-check: bunx esbuild src/features/deepdelve/checks/camp.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { newGame, none } from "@features/deepdelve/checks/gameFixture";
import { CAMP, loadCamp, stationAt } from "@features/deepdelve/engine/camp";
import { step } from "@features/deepdelve/engine/clock";

{
  const game = newGame(-1);
  loadCamp(game, 0, true);
  assert.equal(stationAt(game), "house");
  game.player.x = CAMP.house + 3;
  assert.equal(stationAt(game), "house");
  game.player.x = CAMP.house + 4;
  assert.equal(stationAt(game), null);
  game.player.x = CAMP.christmas;
  assert.equal(stationAt(game), null);
  assert.equal(stationAt(game, true), "christmas");
}

{
  const g = newGame(-1);
  const p = g.player;
  g.riding = true;
  const hp = p.hp;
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
  step(g, 16, none, null);
  assert.equal(p.hp, hp, "once you pull the lift lever, nothing down there can hurt you");
}

console.log("lift ok");
