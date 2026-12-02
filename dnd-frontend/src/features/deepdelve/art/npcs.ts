import morg from "@features/deepdelve/assets/characters/morg.webp";
import hesk from "@features/deepdelve/assets/characters/hesk.webp";
import maren from "@features/deepdelve/assets/characters/maren.webp";
import moss from "@features/deepdelve/assets/characters/moss.webp";
import wick from "@features/deepdelve/assets/characters/wick.webp";
import pip from "@features/deepdelve/assets/characters/pip.webp";
import thora from "@features/deepdelve/assets/characters/thora.webp";
import type { RasterSprite } from "@features/deepdelve/art/rasterSprite";

export interface NpcSprite extends RasterSprite {
  name: string;
  idleMs: number;
  accent?: { x: number; y: number; color: string };
}

export const NPCS = {
  thora: { url: thora, name: "Thora Anvilsong", width: 13, height: 18, idleMs: 650 },
  hesk: { url: hesk, name: "Hesk Saltpenny", width: 13, height: 18, idleMs: 810 },
  pip: { url: pip, name: "Pip Tinkerwhistle", width: 12, height: 14, idleMs: 520 },
  wick: {
    url: wick,
    name: "Old Wick",
    width: 14,
    height: 19,
    idleMs: 940,
    accent: { x: 12, y: 14, color: "#ffe398" },
  },
  maren: { url: maren, name: "Sister Maren", width: 13, height: 18, idleMs: 860 },
  morg: {
    url: morg,
    name: "Captain Morg",
    width: 17,
    height: 22,
    idleMs: 570,
    accent: { x: 10, y: 4, color: "#7fdfff" },
  },
  moss: {
    url: moss,
    name: "Moss",
    width: 15,
    height: 18,
    idleMs: 700,
    accent: { x: 9, y: 13, color: "#ffd285" },
  },
} satisfies Record<string, NpcSprite>;
