// Self-check: bunx esbuild src/features/deepdelve/checks/companions.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { PET_ART, petSprite } from "@features/deepdelve/art/pets";
import { at, newGame, run } from "@features/deepdelve/checks/gameFixture";
import { addMonster } from "@features/deepdelve/engine/actors";
import { damageMonster } from "@features/deepdelve/engine/combat";
import { takePending } from "@features/deepdelve/engine/journal";
import { DUERGAR_KIND, MIMIC_KIND, WYRM_KIND, XORN_KIND } from "@features/deepdelve/engine/monsterKinds";
import { effects, hurt } from "@features/deepdelve/engine/playerEffects";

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
  const game = newGame(9);
  const front = addMonster(game, 1, 5, 2);
  const splash = addMonster(game, 1, 5, 1);
  const behind = addMonster(game, 1, 1, 2);
  for (const m of game.monsters) {
    m.hp = m.maxHp = 100_000;
    m.nextMove = m.nextHit = 1e12;
  }
  run(game, 1000);
  assert.ok(front.hp < 100_000 && splash.hp < 100_000, "the dragon breathes fire through a forward AoE");
  assert.equal(behind.hp, 100_000, "the fire cone does not hit enemies behind the dragon");
  assert.ok(front.burnUntil > game.now && front.armorBrokenUntil > game.now, "the breath burns and exposes enemies");
  assert.ok(front.tauntedUntil > game.now, "the breath taunts enemies");
  const hp = front.hp;
  damageMonster(game, front, 100, false, null);
  assert.equal(front.hp, hp - 125, "armor break increases follow-up damage by 25 percent");
  game.petActor!.px = 4;
  front.x = 5;
  front.dmg = 10;
  front.windupUntil = game.now;
  const playerHp = game.player.hp;
  run(game, 16);
  assert.equal(game.player.hp, playerHp, "taunted enemies spend their attack on the dragon");
}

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

{
  const game = newGame(7);
  game.depth = 8;
  const enemy = addMonster(game, 1, 5, 2);
  enemy.hp = enemy.maxHp = 5000;
  enemy.nextMove = enemy.nextHit = 1e12;
  const pet = game.petActor;
  assert.ok(pet);

  run(game, 600);
  assert.equal(enemy.hp, 3200, "the Pocket Mimic's first lick deals 1800 damage");
  assert.equal(Math.round(pet.nextAction - enemy.stunUntil), 200, "the stun lasts 800 ms of the 1000 ms cooldown");
  assert.deepEqual(pet.lickTarget, { x: 5, y: 2 }, "the lick animation reaches the struck enemy");
  const firstStun = enemy.stunUntil;

  run(game, 1000);
  assert.equal(enemy.hp, 1400);
  assert.ok(enemy.stunUntil > firstStun && enemy.stunUntil > game.now, "every lick reapplies the stun");
  run(game, 1000);
  assert.equal(enemy.hp, 1, "the Mimic still leaves the last blow to the player on deep floors");
}

{
  const game = newGame(7);
  const chest = addMonster(game, MIMIC_KIND, 5, 2);
  chest.nextMove = chest.nextHit = 1e12;
  run(game, 600);
  assert.equal(chest.hp, chest.maxHp, "the Chest Mimic is still immune to physical damage");
  assert.ok(chest.stunUntil > game.now, "the clang does not replace the longer lick stun");
}

{
  const game = newGame(7, ["############", "#..........#", "#..........#", "############"]);
  const wyrm = addMonster(game, WYRM_KIND, 4, 2);
  wyrm.hp = wyrm.maxHp = 5000;
  wyrm.awake = true;
  wyrm.nextSlam = wyrm.nextHit = 1e12;

  run(game, 600);
  assert.ok(wyrm.stunUntil > game.now);
  wyrm.windupUntil = game.now;
  run(game, 16);
  assert.equal(game.player.hp, game.stats.maxHp, "the stunned Wyrm cannot finish its bite");
  game.now = wyrm.stunUntil;
  run(game, 16);
  assert.ok(game.player.hp < game.stats.maxHp, "the Wyrm resumes attacking once the stun expires");
}

{
  const game = newGame(6);
  const enemy = addMonster(game, 1, 5, 2);
  enemy.nextMove = enemy.nextHit = 1e12;
  assert.equal(game.petActor?.art.name, "Moss Guardian", "existing Blink Dog ownership equips the Guardian");
  run(game, 1000);
  assert.equal(enemy.hp, enemy.maxHp, "the Guardian stays out of combat");
  assert.deepEqual(effects(game), [], "the Guardian saves its ward at full health");

  hurt(game, 4);
  run(game, 16);
  assert.equal(game.player.hp, 19, "the ward restores 15% of max health");
  assert.deepEqual(effects(game), [{ key: "mossWard", left: 4000 }]);
  hurt(game, 8);
  assert.equal(game.player.hp, 15, "the active ward halves incoming damage");

  game.now += 4000;
  assert.deepEqual(effects(game), [], "the ward expires after four seconds");
  hurt(game, 8);
  run(game, 16);
  assert.equal(game.player.hp, 7, "the Guardian waits for its cooldown even when health is low");

  game.now += 4000;
  game.player.lastHurt = game.now;
  run(game, 16);
  assert.equal(game.player.hp, 10, "the Guardian casts again after eight seconds");
}

{
  const game = newGame(6);
  hurt(game, 6);
  game.asleep = true;
  run(game, 16);
  assert.equal(game.player.hp, 14);
  assert.deepEqual(effects(game), [], "the Guardian stays idle while the player sleeps");

  game.asleep = false;
  game.player.poisonUntil = game.player.nextPoison = game.now + 2000;
  run(game, 16);
  assert.equal(game.player.hp, 14, "poison blocks the heal");
  assert.ok(
    effects(game).some(({ key }) => key === "mossWard"),
    "the Guardian still shields a poisoned player",
  );
}
