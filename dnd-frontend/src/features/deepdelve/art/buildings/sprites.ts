import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";
import bentNail from "@features/deepdelve/assets/environment/saltbell/buildings/bent-nail.webp";
import chapel from "@features/deepdelve/assets/environment/saltbell/buildings/chapel.webp";
import forge1 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/1.webp";
import forge10 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/10.webp";
import forge2 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/2.webp";
import forge3 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/3.webp";
import forge4 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/4.webp";
import forge5 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/5.webp";
import forge6 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/6.webp";
import forge7 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/7.webp";
import forge8 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/8.webp";
import forge9 from "@features/deepdelve/assets/environment/saltbell/buildings/forge/9.webp";
import home1 from "@features/deepdelve/assets/environment/saltbell/buildings/home/1.webp";
import home2 from "@features/deepdelve/assets/environment/saltbell/buildings/home/2.webp";
import home3 from "@features/deepdelve/assets/environment/saltbell/buildings/home/3.webp";
import home4 from "@features/deepdelve/assets/environment/saltbell/buildings/home/4.webp";
import home5 from "@features/deepdelve/assets/environment/saltbell/buildings/home/5.webp";
import lift from "@features/deepdelve/assets/environment/saltbell/buildings/lift.webp";
import lighthouse from "@features/deepdelve/assets/environment/saltbell/buildings/lighthouse.webp";
import market from "@features/deepdelve/assets/environment/saltbell/buildings/market.webp";
import menagerie from "@features/deepdelve/assets/environment/saltbell/buildings/menagerie.webp";
import outpost from "@features/deepdelve/assets/environment/saltbell/buildings/outpost.webp";
import reevesPost from "@features/deepdelve/assets/environment/saltbell/buildings/reeves-post.webp";
import smithy from "@features/deepdelve/assets/environment/saltbell/buildings/smithy.webp";

export interface BuildingSprite extends RasterSprite {
  anchor: number;
}

export type BuildingPoint = readonly [x: number, y: number];

function sprite(url: string, width: number, height: number, anchor: number): BuildingSprite {
  return { url, width, height, anchor };
}

export const BUILDINGS = {
  lift: sprite(lift, 67, 45, 33),
  smithy: {
    ...sprite(smithy, 76, 44, 37),
    chimney: [12, 0],
    hearth: [28, 36],
    anvil: [38, 37],
  },
  market: { ...sprite(market, 70, 40, 35), lamp: [62, 25], sign: [68, 11] },
  menagerie: { ...sprite(menagerie, 68, 41, 34), lamp: [47, 29], sign: [60, 28] },
  chapel: { ...sprite(chapel, 64, 68, 32), belfry: [31, 16], window: [48, 55] },
  reevesPost: { ...sprite(reevesPost, 62, 38, 31), window: [43, 26], pennant: [31, 1] },
  bentNail: { ...sprite(bentNail, 82, 55, 42), chimney: [75, 0], window: [64, 45], sign: [79, 35] },
  lighthouse: { ...sprite(lighthouse, 72, 81, 52), lantern: [22, 16] },
  outpost: { ...sprite(outpost, 15, 17, 3), beacon: [4, 6] },
} as const;

interface ForgeArt extends BuildingSprite {
  hearth: BuildingPoint;
  chimney?: BuildingPoint;
}

const FORGES: readonly ForgeArt[] = [
  { ...sprite(forge1, 52, 22, 25), hearth: [25, 19] },
  { ...sprite(forge2, 56, 30, 28), hearth: [28, 26], chimney: [28, 0] },
  { ...sprite(forge3, 60, 36, 31), hearth: [31, 32], chimney: [31, 0] },
  { ...sprite(forge4, 64, 40, 32), hearth: [32, 36], chimney: [28, 0] },
  { ...sprite(forge5, 67, 42, 34), hearth: [34, 37], chimney: [30, 0] },
  { ...sprite(forge6, 70, 45, 36), hearth: [36, 41], chimney: [25, 0] },
  { ...sprite(forge7, 72, 47, 36), hearth: [36, 42], chimney: [25, 0] },
  { ...sprite(forge8, 76, 54, 38), hearth: [38, 48], chimney: [38, 0] },
  { ...sprite(forge9, 80, 59, 40), hearth: [40, 54], chimney: [22, 0] },
  { ...sprite(forge10, 84, 63, 42), hearth: [42, 58], chimney: [25, 0] },
];

interface HomeArt extends BuildingSprite {
  chimney: BuildingPoint;
  window: BuildingPoint;
}

const HOMES: readonly HomeArt[] = [
  { ...sprite(home1, 48, 42, 19), chimney: [6, 0], window: [34, 29] },
  { ...sprite(home2, 56, 53, 18), chimney: [10, 0], window: [38, 39] },
  { ...sprite(home3, 65, 74, 19), chimney: [8, 0], window: [44, 57] },
  { ...sprite(home4, 76, 82, 27), chimney: [13, 7], window: [57, 65] },
  { ...sprite(home5, 93, 78, 53), chimney: [17, 0], window: [53, 36] },
];

function atLevel<T>(sprites: readonly T[], level: number): T {
  return sprites[Math.max(1, Math.min(sprites.length, level || 1)) - 1];
}

export const forgeArt = (level: number) => atLevel(FORGES, level);
export const homeArt = (level: number) => atLevel(HOMES, level);
