import { BUILDINGS } from "@features/deepdelve/art/buildings/sprites";
import { chimneySmoke, hangingSign } from "@features/deepdelve/render/buildings/animations";
import { drawRasterSprite } from "@features/deepdelve/render/rasterSprites";
import { buildingLight } from "@features/deepdelve/render/buildings/sprite";
import { glow } from "@features/deepdelve/render/effects";
import { ARCH, type Ctx, LIFT_X, LIGHTHOUSE, TAVERN, WARDEN } from "@features/deepdelve/render/scenery/layout";
import { moonAt } from "@features/deepdelve/render/scenery/sky";

const { reevesPost, bentNail, lighthouse, outpost } = BUILDINGS;
const REEVE_X = WARDEN + 20;
const TAVERN_X = TAVERN + 29;
const LANTERN_X = LIGHTHOUSE - lighthouse.anchor + lighthouse.lantern[0];

export const LANDMARKS = [
  { x: REEVE_X, y: reevesPost.height + 5, name: "Reeve's Post" },
  { x: TAVERN_X, y: bentNail.height + 5, name: "The Bent Nail" },
  { x: LANTERN_X, y: lighthouse.height + 5, name: "Saltbell Light" },
  { x: 1600, y: 70, name: "The Obsidian Gale" },
];

export function drawOutpost(ctx: Ctx, now: number, x: number, baseline: number, width: number) {
  const left = x - outpost.anchor;
  const top = baseline - outpost.height;
  if (!drawRasterSprite(ctx, outpost, left, top, width)) return;
  ctx.fillStyle = Math.floor(now / 900) % 3 ? "#fb9762" : "#7c493e";
  ctx.fillRect(left + outpost.beacon[0], top + outpost.beacon[1], 1, 1);
}

export function drawLandmarks(ctx: Ctx, now: number, ox: number, ground: number, width: number) {
  const reeveLeft = REEVE_X + ox - reevesPost.anchor;
  const reeveTop = ground - reevesPost.height;
  if (drawRasterSprite(ctx, reevesPost, reeveLeft, reeveTop, width)) {
    const x = reeveLeft + reevesPost.pennant[0];
    const y = reeveTop + reevesPost.pennant[1];
    const wave = Math.round(Math.sin(now / 240) * 2);
    ctx.fillStyle = "#b09676";
    ctx.fillRect(x, y - 10, 1, 10);
    ctx.fillStyle = "#a6504f";
    ctx.fillRect(x + 1, y - 9, 6, 4);
    ctx.fillRect(x + 7, y - 8 + wave, 4, 3);
    ctx.fillStyle = "#efad81";
    ctx.fillRect(x + 2, y - 8, 3, 1);
  }

  const tavernLeft = TAVERN_X + ox - bentNail.anchor;
  const tavernTop = ground - bentNail.height;
  if (drawRasterSprite(ctx, bentNail, tavernLeft, tavernTop, width)) {
    chimneySmoke(ctx, tavernLeft + bentNail.chimney[0], tavernTop + bentNail.chimney[1], now + 1300);
    hangingSign(ctx, tavernLeft + bentNail.sign[0], tavernTop + bentNail.sign[1], now, "#e29c69");
  }

  drawRasterSprite(ctx, lighthouse, LIGHTHOUSE + ox - lighthouse.anchor, ground - lighthouse.height, width);
}

export function landmarkLights(ctx: Ctx, now: number, ox: number, ground: number, width: number) {
  const moon = moonAt(width, ox);
  glow(ctx, moon.x, moon.y, 30, [200, 200, 255], 0.16);
  const archLamp = LIFT_X + ox - ARCH.half + 5;
  if (archLamp > -14 && archLamp < width + 14) glow(ctx, archLamp, ground - ARCH.rise + 5, 14, [255, 190, 90], 0.3);

  const warm = [255, 190, 100];
  buildingLight(ctx, width, reevesPost, REEVE_X + ox, ground, reevesPost.window, 12, warm, 0.17);
  buildingLight(ctx, width, bentNail, TAVERN_X + ox, ground, bentNail.window, 13, warm, 0.17);
  buildingLight(ctx, width, lighthouse, LIGHTHOUSE + ox, ground, lighthouse.lantern, 18, [255, 240, 180], 0.35);

  const x = LANTERN_X + ox;
  const y = ground - lighthouse.height + lighthouse.lantern[1];
  const sweep = Math.cos(now / 1600);
  const end = x + 150 * sweep;
  if (Math.max(x, end) <= 0 || Math.min(x, end) >= width || Math.abs(end - x) < 1) return;
  const spread = 14 * Math.abs(sweep);
  const beam = ctx.createLinearGradient(x, y, end, y);
  beam.addColorStop(0, "rgba(255,240,180,0.22)");
  beam.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(end, y - spread);
  ctx.lineTo(end, y + spread);
  ctx.fill();
}
