import type { Grid } from "@features/deepdelve/art/pixel";

export interface RasterSprite {
  url: string;
  width: number;
  height: number;
  atlas?: { column: number; row: number; columns: number; rows: number };
}

export type MaterialArt = Grid | RasterSprite;
