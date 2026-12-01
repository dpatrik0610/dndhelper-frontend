import type { DepthInfo, MiningStats, MiningTrip } from "@features/deepdelve/api/types";
import { PET_ART } from "@features/deepdelve/art/pets";
import { step } from "@features/deepdelve/engine/clock";
import type { Game, Keys } from "@features/deepdelve/engine/model";
import { addMonster } from "@features/deepdelve/engine/actors";
import { createGame } from "@features/deepdelve/engine/session";

export const W = 12;

export const rows = [
  "############",
  "#......0000#",
  "#......0000#",
  "#000000A000#",
  "#0000000000#",
  "#0000000000#",
  "#0000000000#",
  "############",
];

export const stats: MiningStats = {
  power: 3,
  swingMs: 650,
  light: 2.2,
  maxHp: 20,
  critZone: 0.12,
  critMult: 1,
  luck: 0,
  yield: 1,
  capacity: 60,
  maxDepth: 1,
  reach: 1,
  wide: false,
  vein: false,
  cleave: false,
  oreSight: 0,
  setBonus: 0,
  armor: 0,
  chainCrit: false,
  dashMult: 1,
  dashTiles: 2,
  dashMs: 1200,
};

const depth: DepthInfo = {
  number: 1,
  name: "Shallow Seams",
  stoneHp: 5,
  sealHp: 40,
  monsterHp: 12,
  monsterDamage: 3,
  killLoot: 3,
};

export const none: Keys = { left: false, right: false, up: false, down: false, jump: false, attack: false };

const tiers = { pickaxe: 0, gauntlets: 0, helm: 0, charm: 0, satchel: 0, boots: 0 };

export const newGame = (pet: number, map = rows, liftY = 2) =>
  createGame(
    {
      W,
      H: map.length,
      liftX: 3,
      liftY,
      oreHp: [10],
      oreNames: ["Copper"],
      hotOre: -1,
      oreColors: ["#c8743a"],
      depths: [depth],
      stats,
      tiers,
      forgeLevel: 1,
      houseLevel: 1,
      firebolt: false,
      potions: 0,
      torchStock: 2,
      holyTorchStock: 0,
      overload: 1.5,
      pet:
        pet >= 0
          ? {
              art: PET_ART[pet],
              key: ["bat", "moth", "toad", "ferret", "beetle", "owlbear", "blinkdog", "mimic", "wisp", "dragon"][pet],
            }
          : null,
    },
    testTrip(map),
    0,
  );

export const run = (g: Game, ms: number, keys: Partial<Keys> = {}, aim: { x: number; y: number } | null = null) => {
  let minY = 99;
  for (let t = 0; t < ms; t += 1000 / 60) {
    step(g, 1000 / 60, { ...none, ...keys }, aim);
    minY = Math.min(minY, g.player.y);
  }
  return minY;
};

export const at = (x: number, y: number) => y * W + x;

export const foe = (g: Game, kind: number, x: number, y: number) => {
  const monster = addMonster(g, kind, x, y);
  Object.assign(monster, { id: kind * 100 + x, hp: 50, maxHp: 50, dmg: 1, moveMs: 200, nextMove: 0, nextSlam: 0 });
  g.nextSpawn = Infinity;
  return monster;
};

export const reachedYou = (gm: Game, m: { x: number; y: number }) =>
  Math.abs(m.x - gm.player.x) <= 1 && (m.y === gm.player.y || m.y === gm.player.y - 1);

export function testTrip(map = rows): MiningTrip {
  return { depth: 1, map: map.join(""), ladders: [], torches: [], satchel: {}, trader: -1, motherlode: -1, wares: {} };
}

export const cave = ["############", "#...%..A...#", "#..........#", "#0000000000#", "############"];

export const saved = testTrip();
