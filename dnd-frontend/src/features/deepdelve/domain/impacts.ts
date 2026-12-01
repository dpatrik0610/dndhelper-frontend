export type ImpactStyle =
  | "strike"
  | "fire"
  | "blast"
  | "ward"
  | "heal"
  | "treasure"
  | "forge"
  | "wyrm"
  | "byeshkDash"
  | "crimson"
  | "stellar"
  | "singularity";

export const COSMIC_FIRE = { shadow: "#35318d", flame: "#568bff", core: "#d8f6ff", rgb: [97, 122, 255] } as const;

export interface Impact {
  x: number;
  y: number;
  at: number;
  style: ImpactStyle;
  radius: number;
  color?: string;
}

export const IMPACT_PALETTE = {
  strike: ["#ffbc62", "#fff5d2", 300, 8],
  fire: ["#f55227", "#fff196", 460, 12],
  blast: ["#fe782e", "#fff3ba", 600, 24],
  ward: ["#70b7ff", "#e8feff", 480, 12],
  heal: ["#e687c4", "#ffe1ed", 720, 8],
  treasure: ["#f5bd52", "#fff6d6", 920, 12],
  forge: ["#b49aff", "#fff7db", 1100, 10],
  wyrm: ["#ff7140", "#ffe0a2", 1300, 24],
  byeshkDash: ["#a866ff", "#f6d5ff", 420, 6],
  crimson: ["#c20d36", "#ff91a2", 460, 18],
  stellar: ["#8067ea", COSMIC_FIRE.core, 520, 20],
  singularity: [COSMIC_FIRE.flame, COSMIC_FIRE.core, 850, 32],
} as const satisfies Record<ImpactStyle, readonly [string, string, number, number]>;

export const impactDuration = (style: ImpactStyle) => IMPACT_PALETTE[style][2];
