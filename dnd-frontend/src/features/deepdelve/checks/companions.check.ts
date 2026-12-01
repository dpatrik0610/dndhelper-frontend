// Self-check: bunx esbuild src/features/deepdelve/checks/companions.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { PET_ART, petSprite } from "@features/deepdelve/art/pets";
import { at, newGame, run } from "@features/deepdelve/checks/gameFixture";
import { addMonster } from "@features/deepdelve/engine/actors";
import { takePending } from "@features/deepdelve/engine/journal";
import { DUERGAR_KIND, XORN_KIND } from "@features/deepdelve/engine/monsterKinds";

const g = newGame(0);

Object.assign(addMonster(g, 1, 5, 2), { hp: 12, maxHp: 12, dmg: 0, moveMs: 99_999, nextMove: 1e9, nextHit: 1e9 });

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
  assert.ok(
    petSprite(PET_ART[4]).every((row) => row.length === 16 && !row.includes("#ff00ff")),
    "the sword sprite uses the full pet grid and palette",
  );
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
