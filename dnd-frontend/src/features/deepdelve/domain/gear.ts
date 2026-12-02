export const GEAR_SLOTS = ["pickaxe", "gauntlets", "helm", "charm", "satchel", "boots"] as const;

export type GearSlot = (typeof GEAR_SLOTS)[number];

export type Tiers = Record<GearSlot, number>;

const AURA_TIERS = [6, 7, 8, 9, 10] as const;
export type AuraTier = (typeof AURA_TIERS)[number];

export function gearAuraTier(setBonus: number): AuraTier | undefined {
  return AURA_TIERS.find((tier) => tier === setBonus);
}

export const SETS: {
  tier: number;
  name: string;
  base: string;
  gem: string | null;
  accent?: string;
  perSlot?: Partial<Record<GearSlot, string>>;
}[] = [
  {
    tier: 0,
    name: "Scrapper's Kit",
    base: "#8b4a2b",
    gem: null,
    perSlot: { gauntlets: "#b5a58a", helm: "#8a5a36", charm: "#8f8c86", satchel: "#a88d5e", boots: "#6b4423" },
  },
  { tier: 1, name: "Copper", base: "#c8743a", gem: null },
  { tier: 2, name: "Iron", base: "#8a9099", gem: null },
  { tier: 3, name: "Gold", base: "#e8b53e", gem: "#e0314b" },
  { tier: 4, name: "Cold Iron", base: "#6f90ab", gem: "#9fe6ff" },
  { tier: 5, name: "Darksteel", base: "#4a5060", gem: "#ffb020" },
  { tier: 6, name: "Byeshk", base: "#8a5bb5", gem: "#f0a8ff", accent: "#d9b8ff" },
  { tier: 7, name: "Cinderite", base: "#e0782a", gem: "#fff1b0", accent: "#ffd23f" },
  { tier: 8, name: "Mithral", base: "#b5d8ef", gem: "#3d7bff", accent: "#ffffff" },
  { tier: 9, name: "Adamantine", base: "#b3242c", gem: "#ff6c7d", accent: "#ff9b9b" },
  { tier: 10, name: "Starmetal", base: "#7f9cff", gem: "#ffffff", accent: "#fff6c8" },
];

const ITEM_NAMES: Record<GearSlot, [string, string]> = {
  pickaxe: ["Rusty Pickaxe", "Pickaxe"],
  gauntlets: ["Bare Knuckles", "Gauntlets"],
  helm: ["Candle Cap", "Lantern Helm"],
  charm: ["Lucky Pebble", "Strike Charm"],
  satchel: ["Torn Sack", "Satchel"],
  boots: ["Worn Shoes", "Boots"],
};

export const itemName = (slot: GearSlot, tier: number) =>
  tier > 10
    ? "Bag of Holding"
    : tier === 0
      ? ITEM_NAMES[slot][0]
      : `${SETS[tier].name}${tier === 7 ? " Iron" : ""} ${ITEM_NAMES[slot][1]}`;
