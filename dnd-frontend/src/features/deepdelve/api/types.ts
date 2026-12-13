import type { GearSlot } from "@features/deepdelve/domain/gear";

export type OreCounts = Record<string, number>;

export type SlotKey = GearSlot;

export interface MiningStats {
  power: number;
  swingMs: number;
  light: number;
  maxHp: number;
  critZone: number;
  critMult: number;
  luck: number;
  yield: number;
  capacity: number;
  maxDepth: number;
  reach: number;
  wide: boolean;
  vein: boolean;
  cleave: boolean;
  oreSight: number;
  setBonus: number;
  armor: number;
  chainCrit: boolean;
  dashMult: number;
  dashTiles: number;
  dashMs: number;
}

export interface Ore {
  key: string;
  name: string;
  color: string;
  lore: string;
  hardness: number;
  value: number;
  bombHits?: number;
  crawls?: boolean;
}

export interface MiningTier {
  tier: number;
  name: string;
  cost: OreCounts | null;
  stats: MiningStats;
}

export interface MiningSlot {
  key: SlotKey;
  noun: string;
  stat: string;
  tiers: MiningTier[];
}

export interface ForgeInfo {
  level: number;
  name: string;
  maxTier: number;
  discount: number;
  cost: OreCounts | null;
  coinCost?: number;
}

export interface AlloyInfo {
  key: string;
  name: string;
  color: string;
  lore: string;
  tier: number;
  recipe: OreCounts;
}

export interface PetInfo {
  key: string;
  name: string;
  tier: number;
  mythic: boolean;
  cost: OreCounts;
}

export interface HouseInfo {
  level: number;
  name: string;
  cost: number;
  sellBonus: number;
  belt: number;
}

export interface DepthInfo {
  number: number;
  name: string;
  stoneHp: number;
  sealHp: number;
  monsterHp: number;
  monsterDamage: number;
  killLoot: number;
}

export interface MiningConfig {
  ores: Ore[];
  slots: MiningSlot[];
  forges: ForgeInfo[];
  pets: PetInfo[];
  depths: DepthInfo[];
  mapW: number;
  mapH: number;
  liftX: number;
  liftY: number;
  foxNeeds: number;
  houses: HouseInfo[];
  maxTorchStock: number;
  holyTorchFrom?: number;
  bombPouchOreCost?: OreCounts;
  bombPouchCap?: number;
  torchPrice: number;
  potionPrice: number;
  fireboltPrice: number;
  overload: number;
  mossBuys: number;
  church?: Record<string, number>;
  maxRevives?: number;
  maxRecalls?: number;
  maxBlessingMinutes?: number;
  alloys?: AlloyInfo[];
}

export interface MiningTrip {
  depth: number;
  map: string;
  oreBlasts?: Record<number, number>;
  crawledVeins?: number[];
  ladders: number[];
  torches: number[];
  holyTorches?: number[];
  satchel: OreCounts;
  trader: number | null;
  motherlode: number | null;
  wyrm?: number | null;
  w?: number;
  wares: Record<string, number> | null;
  boons?: string[];
  pile?: OreCounts;
  hp?: number | null;
  pos?: number | null;
}

export type QuestRank = "easy" | "medium" | "hard";

export interface QuestNeed {
  kind: "ore" | "alloy" | "kill";
  key: string;
  count: number;
  done: number;
}

export interface MiningQuest {
  id: string;
  rank: QuestRank;
  title: string;
  line: string;
  depth: number;
  needs: QuestNeed[];
  coins: number;
  reward: OreCounts;
  minutes: number;
  due: string | null;
  opens?: string | null;
}

export interface MiningChristmasCalendar {
  startsAt: number;
  serverNow: number;
  gifts: number[];
  claimed: number[];
  bonusGifts?: Record<number, OreCounts>;
  blessingDay?: number | null;
}

export interface MiningState {
  ores: OreCounts;
  mined: OreCounts;
  gear: Partial<Record<SlotKey, number>>;
  forged?: Partial<Record<SlotKey, number>>;
  forgeLevel: number;
  pets: string[];
  pet: string | null;
  pages: number[];
  firebolt: boolean;
  fireball?: boolean;
  potions: number;
  revives?: number;
  recalls?: number;
  bombs?: number;
  dragonFireballReadyAt?: string | null;
  starfallReadyAt?: string | null;
  bombCap?: number;
  bombPouch?: boolean;
  greaterPotions?: number;
  blessings?: Record<string, number>;
  foxRevealed: boolean;
  deepestDepth: number;
  stats: MiningStats;
  renown: number;
  swings: number;
  crits: number;
  nodesBroken: number;
  kills: number;
  wyrmKills?: number;
  trip: MiningTrip | null;
  feats: Record<string, number>;
  achievements: string[];
  coins: number;
  houseLevel: number;
  torchStock: number;
  holyTorchStock?: number;
  belt: number;
  prices: OreCounts;
  quests?: MiningQuest[];
  questsDone?: number;
  christmas?: MiningChristmasCalendar;
}

export interface Break {
  i: number;
  s: number;
  c: number;
  crawlTo?: number;
}

export interface DigRequest {
  breaks: Break[];
  ladders: number[];
  torches: number[];
  holyTorches?: number[];
  kills: number;
  mimics: number[];
  drank: number;
  bombs?: { i: number; after: number }[];
  dragonFireballs?: { i: number; after: number }[];
  starfallMeteors?: { i: number; after: number }[];
  drankGreater?: number;
  wyrm?: boolean;
  salamanders?: number;
  feats?: Record<string, number>;
  unlocked?: string[];
  hp?: number;
  pos?: number;
}

export interface DigResult {
  satchel: OreCounts;
  drops: OreCounts;
  deepestDepth: number;
  trip: MiningTrip | null;
  cores?: number;
  loot?: { i: number; ores: OreCounts }[];
  diamonds?: number;
  pile?: OreCounts;
  wyrmCoins?: number;
  bag?: boolean;
  quests?: MiningQuest[];
  feats?: Record<string, number> | null;
  wyrmKills?: number | null;
  torchStock?: number;
  holyTorchStock?: number;
  bombs?: number;
  dragonFireballReadyAt?: string | null;
  starfallReadyAt?: string | null;
}

export interface MiningScore {
  username: string;
  renown: number;
  gear: Partial<Record<SlotKey, number>>;
  deepestDepth: number;
  nodesBroken: number;
  forgeLevel: number;
  houseLevel: number;
  coins: number;
  diamonds: number;
  achievements?: number;
}
