import shipUrl from "@features/deepdelve/assets/environment/saltbell/obsidian-gale.webp";
import { CAMP } from "@features/deepdelve/engine/camp";
import {
  DOCK_LAMP,
  drawHarborDock,
  drawHarborWater,
  pixelLine,
  SHORE,
  WATER,
} from "@features/deepdelve/render/scenery/harborTerrain";
import { type Ctx, T } from "@features/deepdelve/render/scenery/layout";
import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";

const SHIP = { left: 1368, width: 430, keel: 14, deck: -28 };
const getShip = rasterTexture(shipUrl);

const GANGWAY = { foot: CAMP.ship * T + 22, top: CAMP.ship * T + 62 };

function drawShip(ctx: Ctx, x: number, deckY: number, waterY: number, keelY: number) {
  const image = getShip();
  if (image) {
    const height = Math.round((SHIP.width * image.naturalHeight) / image.naturalWidth);
    ctx.drawImage(image, x, keelY - height, SHIP.width, height);
    return;
  }

  ctx.fillStyle = "#221922";
  ctx.beginPath();
  ctx.moveTo(x + 10, deckY - 12);
  ctx.lineTo(x + 60, deckY);
  ctx.lineTo(x + SHIP.width - 22, deckY);
  ctx.lineTo(x + SHIP.width - 77, keelY);
  ctx.lineTo(x + 45, keelY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#412c25";
  ctx.fillRect(x + 51, waterY - 16, SHIP.width - 91, 2);
  for (const [offset, height] of [
    [94, 113],
    [209, 147],
    [320, 105],
  ]) {
    ctx.fillRect(x + offset, deckY - height, 3, height);
  }
}

export function harbor(ctx: Ctx, now: number, ox: number, gy: number, VW: number) {
  const left = SHORE + ox;
  if (left >= VW) return;
  const surf = gy + WATER;

  const shipX = SHIP.left + ox;
  const bob = Math.round(Math.sin(now / 1400));
  const deckY = gy + SHIP.deck + bob;
  if (shipX < VW && shipX + SHIP.width > 0) drawShip(ctx, shipX, deckY, surf, gy + SHIP.keel + bob);

  drawHarborWater(ctx, left, gy, VW, now);

  ctx.fillStyle = "#6b4423";
  pixelLine(ctx, GANGWAY.foot + ox, gy - 1, GANGWAY.top + ox, deckY);
  pixelLine(ctx, GANGWAY.foot + ox + 1, gy - 1, GANGWAY.top + ox + 1, deckY);
  ctx.fillStyle = "#3a2618";
  pixelLine(ctx, GANGWAY.foot + ox, gy - 8, GANGWAY.top + ox, deckY - 7);
  for (let k = 1; k < 6; k++) {
    const t = k / 6;
    ctx.fillRect(
      Math.round(GANGWAY.foot + ox + t * (GANGWAY.top - GANGWAY.foot)),
      Math.round(gy - 8 + t * (deckY - gy + 1)),
      1,
      7,
    );
  }

  drawHarborDock(ctx, left, gy, now);
}

export const HARBOR_LIGHTS = [
  [DOCK_LAMP + 5, -26],
  [SHIP.left + 38, SHIP.deck],
] as const;
