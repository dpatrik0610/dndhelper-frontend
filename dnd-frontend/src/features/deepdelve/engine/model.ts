import type { Break, DepthInfo, MiningStats } from "@features/deepdelve/api/types";
import type { Enemy } from "@features/deepdelve/art/enemies";
import type { PetArt } from "@features/deepdelve/art/pets";
import type { Sfx } from "@features/deepdelve/audio/sound";
import type { Tiers } from "@features/deepdelve/domain/gear";
import type { BLESSING_KEYS } from "@features/deepdelve/engine/playerEffects";
import type { Trap } from "@features/deepdelve/engine/traps";
import type { Impact } from "@features/deepdelve/domain/impacts";

export type Keys = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  attack: boolean;
  dash?: boolean;
};

export type Aim = { x: number; y: number } | null;

export type Station =
  | "lift"
  | "christmas"
  | "forge"
  | "smith"
  | "market"
  | "shop"
  | "house"
  | "church"
  | "ship"
  | "trader";

export type Drink = "potion" | "greater";

export type TorchKind = "regular" | "holy";

export type Blessing = (typeof BLESSING_KEYS)[number];

export type Tween = { x: number; y: number; fromX: number; fromY: number; t: number; dur: number };

export interface Player extends Tween {
  face: 1 | -1;
  hp: number;
  nextSwing: number;
  strikeUntil: number;
  slowUntil: number;
  chilledUntil: number;
  burnUntil: number;
  nextBurn: number;
  poisonUntil: number;
  nextPoison: number;
  lastHurt: number;
  hurtUntil: number;
  hangUntil: number;
  jumpAt: number;
  jumpH: number;
  jumpTop: number;
  fell: number;
  landAt: number;
  nextDash: number;
  dashUntil: number;
  dashTrail?: { from: number; to: number; y: number; tier: number };
  invulnUntil: number;
  combo: number;
  comboUntil: number;
  nextSweat: number;
  swingAt: number;
  cleaving: boolean;
  heavyAt: number;
  critStreak: number;
  rootUntil: number;
}

export interface Monster extends Tween {
  id: number;
  def: Enemy;
  kind: number;
  hp: number;
  maxHp: number;
  dmg: number;
  moveMs: number;
  nextMove: number;
  nextHit: number;
  lungeUntil: number;
  flashUntil: number;
  stunUntil: number;
  revived: boolean;
  petBlocked: boolean;
  leaving: number;
  lost: number;
  cell: number;
  slowUntil: number;
  burnUntil: number;
  nextBurn: number;
  armorBrokenUntil: number;
  tauntedUntil: number;
  holyExposureMs: number;
  necroticExposureMs: number;
  windupUntil: number;
  ward: number;
  poise: number;
  gen: number;
  slamAt: number;
  nextSlam: number;
  grappled: boolean;
  rare: boolean;
  awake: boolean;
  breathDir: number;
  breathUntil: number;
  throwAt: number;
  nextThrow: number;
  wormBody?: Tween[];
}

export interface Lob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  dmg: number;
}

export interface Spit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  dmg: number;
}

export interface Grab {
  m: Monster;
  until: number;
  got: number;
  next: -1 | 1;
  nextBite: number;
  left: boolean;
  right: boolean;
}

export interface PetActor {
  art: PetArt;
  key: string;
  px: number;
  py: number;
  face: 1 | -1;
  nextAction: number;
  hopUntil: number;
  lickTarget?: { x: number; y: number };
  wardUntil?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  pickup?: { x: number; y: number; duration: number };
}

export interface Bolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  big: boolean;
  cosmic: boolean;
  dragon?: boolean;
  origin?: { x: number; y: number };
  target?: { x: number; y: number };
}

export interface Note {
  text: string;
  color: string;
  title?: string;
  icon?: string;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface Pending {
  breaks: Break[];
  ladders: number[];
  torches: number[];
  holyTorches: number[];
  kills: number;
  salamanders: number;
  mimics: number[];
  drank: number;
  drankGreater: number;
  bombs: { i: number; after: number }[];
  dragonFireballs: { i: number; after: number }[];
  starfallMeteors: { i: number; after: number }[];
  wyrm: boolean;
  feats: Record<string, number>;
  unlocked: string[];
  hp?: number;
  pos?: number;
}

export interface GameSetup {
  W: number;
  H: number;
  liftX: number;
  liftY: number;
  oreHp: number[];
  oreNames: string[];
  hotOre: number;
  shockOre?: number;
  glowOre?: number;
  crawlOre?: number;
  oreBombHits?: number[];
  oreColors: string[];
  depths: DepthInfo[];
  stats: MiningStats;
  tiers: Tiers;
  pet: { art: PetArt; key: string } | null;
  dragonFireballCooldownMs?: number;
  starfallCooldownMs?: number;
  forgeLevel: number;
  houseLevel: number;
  firebolt: boolean;
  fireball?: boolean;
  blessings?: Partial<Record<Blessing, number>>;
  blessingClock?: () => number;
  bombs?: number;
  greater?: number;
  drink?: Drink;
  potions: number;
  torchStock: number;
  holyTorchStock: number;
  overload: number;
}

export interface Game extends GameSetup {
  camp: boolean;
  hover: Aim;
  target: number;
  splash: number[];
  aimPoint: { x: number; y: number };
  depth: number;
  info: DepthInfo;
  map: Uint8Array;
  dmg: Map<number, { d: number; s: number; c: number; t: number }>;
  oreBlasts: Map<number, number>;
  crawledVeins: Set<number>;
  veinCrawls: Map<number, { to: number; at: number }>;
  ladders: Set<number>;
  torches: Set<number>;
  holyTorches: Set<number>;
  seen: Uint8Array;
  dist: Int16Array;
  player: Player;
  petActor: PetActor | null;
  monsters: Monster[];
  nextSpawn: number;
  startedAt: number;
  now: number;
  parts: Particle[];
  impacts: Impact[];
  texts: FloatText[];
  notes: Note[];
  zs: { x: number; y: number; big: boolean; life: number }[];
  nextZ: number;
  pending: Pending;
  asleep: boolean;
  lastInput: number;
  carried: number;
  fainted: boolean;
  riding: boolean;
  sent: { hp: number; pos: number };
  warned: Set<string>;
  seq: number;
  found: number;
  bolts: Bolt[];
  fallingMeteors: { i: number; at: number }[];
  nextBolt: number;
  nextDragonFireball: number;
  nextStarfall: number;
  nextPotion: number;
  trader: number;
  boons: Set<string>;
  sfx: Sfx[];
  motherlode: number;
  richFound: boolean;
  traps: Trap[];
  dimUntil: number;
  embers: Map<number, number>;
  bombArmed: boolean;
  fuses: { i: number; at: number }[];
  charges: { i: number; at: number }[];
  nextRad: number;
  nextWard: number;
  spits: Spit[];
  lobs: Lob[];
  grab: Grab | null;
  shakeUntil: number;
  shakeMag: number;
  feats: Record<string, number>;
}

export type EffectKey = "poison" | "burn" | "slow" | "chill" | "grab" | "root" | "dim" | "mossWard" | Blessing;
