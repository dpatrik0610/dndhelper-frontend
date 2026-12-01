// Self-check: bunx esbuild src/features/deepdelve/checks/rules.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import type { MiningStats } from "@features/deepdelve/api/types";
import { FORGE_H, FORGE_LEVELS, FORGE_W, forgeSprite } from "@features/deepdelve/art/forge";
import { alloyIcon } from "@features/deepdelve/art/materials";
import { ORE_ART, oreTile, stoneTile } from "@features/deepdelve/art/terrain";
import { newGame, stats } from "@features/deepdelve/checks/gameFixture";
import {
  canAfford,
  characterSheet,
  discounted,
  fillUpTo,
  hpColor,
  renownBreakdown,
  statRows,
} from "@features/deepdelve/domain/progression";
import { burden } from "@features/deepdelve/engine/playerMotion";

assert.equal(hpColor(1), "rgb(90,200,80)");

assert.equal(hpColor(0), "rgb(224,64,48)");

assert.equal(hpColor(2 / 3), "rgb(240,210,60)");

assert.equal(hpColor(1 / 3), "rgb(240,140,40)");

assert.ok(canAfford({ copper: 3 }, { copper: 3 }) && !canAfford({ copper: 1 }, {}) && !canAfford(null, { copper: 9 }));

assert.deepEqual(discounted({ tin: 45, copper: 90 }, 0.2), { tin: 36, copper: 72 });

{
  const ore = ORE_ART.findIndex(({ name }) => name === "Hizagkuur");
  const tile = oreTile(ore, 6);
  assert.ok(tile.length === 16 && tile.every((row) => row.length === 16), "Hizagkuur fits a mine tile");
  assert.equal(tile[0][0], stoneTile(6, ore + 3)[0][0], "Hizagkuur keeps the surrounding stone");
  const pixels = tile.flat();
  assert.ok(
    pixels.includes(ORE_ART[ore].color) && pixels.includes("#ebfcff"),
    "Hizagkuur has bronze and a bright fracture",
  );
  assert.ok(!pixels.includes("#ff00ff"), "Hizagkuur uses a defined palette");
}

assert.equal(FORGE_LEVELS.length, 10, "one forge level per gear tier");

for (const L of FORGE_LEVELS)
  for (const flick of [false, true]) {
    const s = forgeSprite(L.level, flick, 7);
    assert.equal(s.length, FORGE_H, `forge ${L.level} height`);
    assert.ok(
      s.every((r) => r.length === FORGE_W),
      `forge ${L.level} width`,
    );
    assert.ok(!s.flat().includes("#ff00ff"), `forge ${L.level} palette`);
  }

console.log("forge ok");

for (let t = 4; t <= 10; t++) {
  const a = alloyIcon(t, "#8fb8cc");
  assert.ok(a.length === 16 && a.every((r) => r.length === 16), `alloy ${t} is 16x16`);
  assert.ok(!a.flat().includes("#ff00ff"), `alloy ${t} palette`);
}

{
  const base = {
    power: 10,
    swingMs: 500,
    light: 3,
    maxHp: 50,
    critZone: 0.2,
    critMult: 2,
    luck: 0.1,
    yield: 1,
    capacity: 100,
    maxDepth: 3,
    reach: 1,
    wide: false,
    vein: false,
    oreSight: 0,
    chainCrit: false,
  } as unknown as MiningStats;
  const pick = statRows("pickaxe", base, { ...base, power: 20, wide: true });
  assert.equal(pick.rows.find((r) => r.label === "Damage")?.gain, "+10");
  assert.equal(pick.rows.find((r) => r.label === "Reach")?.gain, null);
  assert.deepEqual(pick.perks, [{ label: "Digs 2×2", fresh: true }]);
  const charm = statRows("charm", base, { ...base, critZone: 0.25 });
  assert.equal(charm.rows.find((r) => r.label === "Crit chance")?.gain, "+5%");
  assert.equal(
    statRows("helm", base, base).rows.some((r) => r.label === "Ore sense"),
    false,
  );
}

console.log("stat rows ok");

{
  const ores = [
    { key: "copper", name: "Copper", value: 1 },
    { key: "tin", name: "Tin", value: 2 },
    { key: "iron", name: "Iron", value: 3 },
  ] as never;
  const rows = renownBreakdown(ores, { copper: 10, iron: 5 });
  assert.deepEqual(
    rows.map((r) => [r.name, r.total, r.index]),
    [
      ["Iron", 15, 2],
      ["Copper", 10, 0],
    ],
  );
}

console.log("renown breakdown ok");

{
  const sheet = characterSheet(stats);
  assert.ok(
    sheet.find((r) => r.slot === "satchel")?.rows.some((r) => r.label === "Carries"),
    "sheet lists every slot's stats",
  );
}

console.log("character ok");

{
  const pile = { copper: 30, gold: 8, mithral: 5 };
  assert.deepEqual(
    fillUpTo(pile, ["mithral", "gold", "copper"], 10),
    { mithral: 5, gold: 5 },
    "rarest first, up to the room",
  );
  assert.deepEqual(fillUpTo(pile, ["mithral", "gold", "copper"], 0), {}, "no room, take nothing");
  assert.deepEqual(fillUpTo(pile, ["mithral", "gold", "copper"], 999), pile, "plenty of room, take it all");

  const g = newGame(-1);
  g.carried = g.stats.capacity;
  assert.equal(burden(g), 0, "full but not over: no burden");
  g.carried = g.stats.capacity + Math.round((g.stats.capacity * (g.overload - 1)) / 2);
  assert.ok(Math.abs(burden(g) - 0.5) < 0.05, "halfway into the overload");
  g.carried = g.stats.capacity * 10;
  assert.equal(burden(g), 1, "burden tops out at the hard cap");
}

console.log("loot pile ok");
