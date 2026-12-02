// Self-check: bunx esbuild src/features/deepdelve/checks/combat.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { foe, newGame, none, run, stats } from "@features/deepdelve/checks/gameFixture";
import { cave } from "@features/deepdelve/checks/gameFixture";
import { saved } from "@features/deepdelve/checks/gameFixture";
import { SETS } from "@features/deepdelve/domain/gear";
import { step } from "@features/deepdelve/engine/clock";
import { playerPos } from "@features/deepdelve/engine/coordinates";
import { lightRadius, placeTorch } from "@features/deepdelve/engine/lighting";
import type { Game } from "@features/deepdelve/engine/model";
import {
  effects,
  GLOW_BOOST,
  revive,
  setBlessings,
  SHIELD_CUT,
  WARD_SET,
} from "@features/deepdelve/engine/playerEffects";
import { loadTrip } from "@features/deepdelve/engine/session";
import { T } from "@features/deepdelve/engine/tiles";

const tank = newGame(-1);

tank.stats = { ...stats, armor: 0.3 };

const hp0 = tank.player.hp;

tank.monsters = [];

const brute = foe(tank, 1, 4, 2);

brute.dmg = 10;

run(tank, 100);

assert.equal(tank.player.hp, hp0, "a monster winds up before it bites");

assert.ok(brute.windupUntil > tank.now, "and shows it");

run(tank, 400);

assert.equal(hp0 - tank.player.hp <= 7 && hp0 - tank.player.hp > 0, true, "armor softens hits");

const burner = newGame(-1);

burner.monsters = [];

burner.stats = { ...stats, setBonus: 7, critZone: 1 };

const torch = foe(burner, 1, 4, 2);

torch.hp = torch.maxHp = 400;

torch.dmg = 0;

run(burner, 100, {}, { x: 4.5, y: 2.5 });

const afterHit = torch.hp;

assert.ok(torch.burnUntil > burner.now, "a Cinderite crit sets it burning");

run(burner, 1900);

assert.ok(torch.hp < afterHit, "and the fire keeps biting after the swing");

const slow = newGame(-1);

slow.monsters = [];

slow.stats = { ...stats, setBonus: 6, critZone: 1 };

const snail = foe(slow, 1, 4, 2);

snail.hp = snail.maxHp = 400;

snail.dmg = 0;

run(slow, 100, {}, { x: 4.5, y: 2.5 });

assert.ok(snail.slowUntil > slow.now, "a Starbiter crit slows it");

{
  const leap = newGame(
    -1,
    ["############", "#..........#", "#..........#", "#..........#", "#000.000000#", "############"],
    3,
  );
  leap.monsters = [];
  leap.nextSpawn = 1e12;
  const x0 = leap.player.x;
  const y0 = leap.player.y;
  step(leap, 1000 / 60, { ...none, jump: true, right: true }, null);
  assert.equal(leap.player.x, x0 + 1, "jumping while holding a direction leaps diagonally");
  assert.equal(leap.player.y, y0 - 1, "and still rises a block");
  let last = playerPos(leap);
  let worst = 0;
  for (let t = 0; t < 1200; t += 1000 / 60) {
    step(leap, 1000 / 60, { ...none, right: true }, null);
    const now = playerPos(leap);
    worst = Math.max(worst, Math.hypot(now.x - last.x, now.y - last.y));
    last = now;
  }
  assert.ok(worst < 0.25, `a running leap moves smoothly (${worst.toFixed(2)})`);
  assert.ok(leap.player.x >= x0 + 3 && leap.player.y === y0, "a running leap clears a one-block gap and keeps going");
}

const sparky = newGame(-1);

sparky.monsters = [];

sparky.nextSpawn = 1e12;

sparky.stats = { ...stats, critZone: 1, chainCrit: true };

run(sparky, 100, { down: true });

assert.equal(sparky.dmg.size, 2, "a crit with a tier 8 charm sparks a free hit into a neighbouring block");

const dull = newGame(-1);

dull.monsters = [];

dull.nextSpawn = 1e12;

dull.stats = { ...stats, critZone: 1 };

run(dull, 100, { down: true });

assert.equal(dull.dmg.size, 1, "a plain crit stays on its block");

{
  const sick = newGame(-1);
  assert.deepEqual(effects(sick), [], "no effects on a fresh trip");
  sick.player.poisonUntil = sick.now + 3000;
  sick.dimUntil = sick.now + 1000;
  assert.deepEqual(
    effects(sick).map((e) => [e.key, e.left]),
    [
      ["poison", 3000],
      ["dim", 1000],
    ],
    "active effects list with time left",
  );
  sick.now += 1500;
  assert.deepEqual(
    effects(sick).map((e) => e.key),
    ["poison"],
    "expired effects drop off",
  );
}

{
  const bare = newGame(-1);
  const warded = newGame(-1);
  for (const g of [bare, warded]) {
    g.monsters = [];
    g.nextSpawn = 1e12;
    g.player.poisonUntil = g.now + 5000;
    g.info = { ...g.info, monsterDamage: 100 };
    g.stats = { ...g.stats, maxHp: 1000 };
    g.player.hp = 1000;
  }
  setBlessings(warded, { shield: 60_000 });
  run(bare, 900);
  run(warded, 900);
  const lost = (g: Game) => g.stats.maxHp - g.player.hp;
  assert.ok(
    lost(warded) < lost(bare) && lost(warded) >= lost(bare) * (1 - SHIELD_CUT) - 1,
    "the ward blessing softens every hit",
  );
  assert.ok(
    effects(warded).some((e) => e.key === "shield"),
    "an active blessing shows as an effect",
  );
  const lit = newGame(-1);
  const r = lightRadius(lit);
  setBlessings(lit, { glow: 60_000 });
  assert.equal(lightRadius(lit), r * GLOW_BOOST, "the glow blessing widens your light");
  const mend = newGame(-1);
  mend.monsters = [];
  mend.nextSpawn = 1e12;
  mend.player.hp = mend.stats.maxHp / 2;
  mend.player.lastHurt = mend.now;
  const unblessed = mend.player.hp;
  setBlessings(mend, { regen: 60_000 });
  run(mend, 1000);
  assert.ok(mend.player.hp > unblessed, "the mending blessing heals you outside torchlight");
  setBlessings(mend, {});
  assert.ok(!effects(mend).some((e) => e.key === "regen"), "an expired blessing drops off");
  const fallen = newGame(-1);
  fallen.player.hp = 0;
  fallen.fainted = true;
  revive(fallen);
  assert.ok(
    !fallen.fainted && fallen.player.hp === fallen.stats.maxHp,
    "a revive scroll stands you back up at full health",
  );
  assert.ok(
    fallen.impacts.some((fx) => fx.style === "forge"),
    "reviving leaves a visible burst",
  );
  loadTrip(fallen, saved, fallen.now);
  assert.equal(fallen.impacts.length, 0, "effects from the previous floor are cleared");
}

const lamps = newGame(-1, cave);

for (const x of [2, 3, 5]) {
  lamps.player.x = x;
  placeTorch(lamps);
}

assert.equal(lamps.torches.size, 2, "torches stop at the trip's limit");

assert.ok(lamps.warned.has("torches"), "and the dwarf says he's out");

const duel = newGame(-1);

duel.monsters = [];

const dummy = foe(duel, 1, 5, 2);

dummy.hp = dummy.maxHp = 999;

dummy.stunUntil = 0;

dummy.dmg = 0;

dummy.moveMs = 1e9;

dummy.nextMove = 1e12;

duel.player.x = duel.player.fromX = 4;

duel.stats = { ...duel.stats, critZone: 0, swingMs: 100 };

run(duel, 20, { attack: true });

assert.equal(dummy.x, 6, "a hit knocks the monster back a tile");

assert.ok(dummy.stunUntil > duel.now, "and staggers it");

dummy.x = dummy.fromX = 5;

dummy.stunUntil = 0;

const hp1 = dummy.hp;

run(duel, 110, { attack: true });

dummy.x = dummy.fromX = 5;

run(duel, 110, { attack: true });

assert.equal(hp1 - dummy.hp, 3 + Math.round(3 * 1.5), "every third hit in a row smashes for half again");

const dodger = newGame(-1);

dodger.monsters = [];

const biter = foe(dodger, 1, 4, 2);

biter.dmg = 5;

biter.moveMs = 1e9;

biter.nextMove = 1e12;

const hp2 = dodger.player.hp;

run(dodger, 100);

assert.ok(biter.windupUntil > 0, "the bite is coming");

run(dodger, 50, { left: true, dash: true });

assert.ok(dodger.player.invulnUntil > dodger.now, "dashing grants a moment of safety");

run(dodger, 600);

assert.equal(dodger.player.hp, hp2, "dashing away dodges the bite");

assert.ok(dodger.player.nextDash > dodger.now, "the dash has a cooldown");

const rusher = newGame(-1);

rusher.monsters = [];

const passed = foe(rusher, 1, 4, 2);

passed.moveMs = 1e9;

passed.nextMove = 1e12;

const hp3 = passed.hp;

run(rusher, 50, { right: true, dash: true });

assert.equal(rusher.player.x, 5, "the dash carries you through the monster");

assert.equal(hp3 - passed.hp, stats.power, "and strikes it on the way");

const kicker = newGame(-1);

kicker.monsters = [];

kicker.stats = { ...stats, dashMult: 2 };

const kicked = foe(kicker, 1, 4, 2);

kicked.moveMs = 1e9;

kicked.nextMove = 1e12;

const hp4 = kicked.hp;

run(kicker, 50, { right: true, dash: true });

assert.equal(hp4 - kicked.hp, stats.power * 2, "boots scale the dash strike");

const feather = newGame(-1);

feather.monsters = [];

feather.stats = { ...stats, setBonus: 8, dashTiles: 3 };

run(feather, 50, { right: true, dash: true });

assert.equal(feather.player.x, 6, "a longer dash stat carries you further");
assert.deepEqual(feather.player.dashTrail, { from: 3, to: 6, y: feather.player.y, tier: 8 });

assert.ok(!feather.impacts.some((fx) => fx.style === "byeshkDash"), "other sets keep their own dash effects");

const byeshk = newGame(-1);

byeshk.monsters = [];

byeshk.stats = { ...stats, setBonus: WARD_SET };

const runeX = (byeshk.player.x + 0.5) * T;

const runeY = (byeshk.player.y + 1) * T - 3;
const origin = { from: byeshk.player.x, y: byeshk.player.y, tier: WARD_SET };

run(byeshk, 50, { left: true, dash: true });
const destination = byeshk.player.x;
assert.equal(
  byeshk.parts.filter((part) => part.color === SETS[WARD_SET].gem).length,
  (Math.abs(destination - origin.from) + 1) * 3,
  "Byeshk sheds sparks along the full dash path",
);

run(byeshk, 160, { right: true });
assert.deepEqual(byeshk.player.dashTrail, { ...origin, to: destination }, "the dash keeps its original path when the player turns");

assert.ok(
  byeshk.impacts.some((fx) => fx.style === "byeshkDash" && fx.x === runeX && fx.y === runeY),
  "Byeshk leaves a rune at the dash origin",
);

run(byeshk, 420);

assert.ok(!byeshk.impacts.some((fx) => fx.style === "byeshkDash"), "the dash rune fades out");

const quick = newGame(-1);

quick.stats = { ...stats, dashMs: 800 };

run(quick, 50, { right: true, dash: true });

assert.ok(quick.player.nextDash - quick.now <= 800, "faster boots recharge the dash sooner");

console.log("combat ok");
