import { BUILDINGS, forgeArt, homeArt } from "@features/deepdelve/art/buildings/sprites";
import { NPCS } from "@features/deepdelve/art/npcs";
import { CAMP } from "@features/deepdelve/engine/camp";
import type { Station } from "@features/deepdelve/engine/model";
import { T } from "@features/deepdelve/engine/tiles";
import {
  chapelBell,
  chimneySmoke,
  hammerStrike,
  hangingSign,
  hearthFire,
} from "@features/deepdelve/render/buildings/animations";
import { drawRasterSprite } from "@features/deepdelve/render/rasterSprites";
import { buildingLight } from "@features/deepdelve/render/buildings/sprite";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawNpc } from "@features/deepdelve/render/npcs";

export function drawStations(
  { g, ox, oy, VH, VW, fxNow: now }: RenderFrame,
  { ctx, write }: CanvasSurface,
  near: Station | null,
) {
  const ground = CAMP.ground * T + oy;
  const label = (name: string, x: number, y: number, active: boolean) =>
    write(name, x, y - 5, active ? "#ffb347" : "#a59c8e");

  const lift = BUILDINGS.lift;
  const liftX = CAMP.lift * T + 8 + ox;
  const liftTop = ground - lift.height;
  if (liftX + 40 > 0 && liftX - 40 < VW) {
    ctx.fillStyle = "#050308";
    ctx.fillRect(liftX - 11, ground, 22, VH - ground);
    drawRasterSprite(ctx, lift, liftX - lift.anchor, liftTop, VW);
    const rope = 15 + Math.round(Math.sin(now / 660) * 5);
    ctx.fillStyle = "#815b40";
    ctx.fillRect(liftX, liftTop + 10, 1, rope);
    ctx.fillStyle = "#b1895f";
    ctx.fillRect(liftX - 1, liftTop + 10 + rope, 3, 3);
    drawNpc(ctx, NPCS.wick, liftX - 25, ground, VW, now);
    label("Lift", liftX, liftTop, near === "lift");
    if (near === "lift") write(NPCS.wick.name, liftX - 25, ground - NPCS.wick.height - 4, "#ffb347", 1, 6);
  }

  const forge = forgeArt(g.forgeLevel);
  const forgeX = CAMP.forge * T + 8 + ox;
  const forgeLeft = forgeX - forge.anchor;
  const forgeTop = ground - forge.height;
  if (drawRasterSprite(ctx, forge, forgeLeft, forgeTop, VW)) {
    if (forge.chimney) chimneySmoke(ctx, forgeLeft + forge.chimney[0], forgeTop + forge.chimney[1], now);
    hearthFire(ctx, forgeLeft + forge.hearth[0], forgeTop + forge.hearth[1], now, g.forgeLevel >= 9);
    label("Forge", forgeX, forgeTop, near === "forge");
  }

  const smithy = BUILDINGS.smithy;
  const smithX = CAMP.smith * T + 8 + ox;
  const smithLeft = smithX - smithy.anchor;
  const smithTop = ground - smithy.height;
  if (drawRasterSprite(ctx, smithy, smithLeft, smithTop, VW)) {
    chimneySmoke(ctx, smithLeft + smithy.chimney[0], smithTop + smithy.chimney[1], now + 830);
    hearthFire(ctx, smithLeft + smithy.hearth[0], smithTop + smithy.hearth[1], now);
    drawNpc(ctx, NPCS.thora, smithX - 7, ground, VW, now);
    hammerStrike(ctx, smithLeft + smithy.anvil[0], smithTop + smithy.anvil[1], now);
    label("Thora's Smithy", smithX, smithTop, near === "smith");
  }

  const market = BUILDINGS.market;
  const marketX = CAMP.market * T + 8 + ox;
  const marketLeft = marketX - market.anchor;
  const marketTop = ground - market.height;
  if (drawRasterSprite(ctx, market, marketLeft, marketTop, VW)) {
    hangingSign(ctx, marketLeft + market.sign[0], marketTop + market.sign[1], now, "#eed474");
    drawNpc(ctx, NPCS.hesk, marketX - 12, ground, VW, now);
    label("Hesk's Market", marketX, marketTop, near === "market");
  }

  const menagerie = BUILDINGS.menagerie;
  const pipX = CAMP.shop * T + 8 + ox;
  const pipLeft = pipX - menagerie.anchor;
  const pipTop = ground - menagerie.height;
  if (drawRasterSprite(ctx, menagerie, pipLeft, pipTop, VW)) {
    hangingSign(ctx, pipLeft + menagerie.sign[0], pipTop + menagerie.sign[1], now + 850, "#9dbc91");
    drawNpc(ctx, NPCS.pip, pipX - 12, ground, VW, now);
    label("Pip's Menagerie", pipX, pipTop, near === "shop");
  }

  const home = homeArt(g.houseLevel);
  const homeX = CAMP.house * T + 8 + ox;
  const homeLeft = homeX - home.anchor;
  const homeTop = ground - home.height;
  if (drawRasterSprite(ctx, home, homeLeft, homeTop, VW)) {
    chimneySmoke(ctx, homeLeft + home.chimney[0], homeTop + home.chimney[1], now + 650);
    label("Home", homeX, homeTop, near === "house");
  }

  const chapel = BUILDINGS.chapel;
  const chapelX = CAMP.church * T + 8 + ox;
  const chapelLeft = chapelX - chapel.anchor;
  const chapelTop = ground - chapel.height;
  if (drawRasterSprite(ctx, chapel, chapelLeft, chapelTop, VW)) {
    chapelBell(ctx, chapelLeft + chapel.belfry[0], chapelTop + chapel.belfry[1], now);
    drawNpc(ctx, NPCS.maren, chapelX + 30, ground, VW, now);
    label("Saltbell Chapel", chapelX, chapelTop, near === "church");
  }
}

export function stationLights(ctx: CanvasRenderingContext2D, { g, VW, ox, oy, fxNow: now }: RenderFrame) {
  const ground = CAMP.ground * T + oy;
  const forge = forgeArt(g.forgeLevel);
  const home = homeArt(g.houseLevel);
  const pulse = 0.17 + Math.cos(now / 230) * 0.035;
  const warm = [255, 202, 115];
  buildingLight(
    ctx,
    VW,
    forge,
    CAMP.forge * T + 8 + ox,
    ground,
    forge.hearth,
    34,
    g.forgeLevel >= 9 ? [164, 196, 255] : [255, 141, 54],
    pulse,
  );
  buildingLight(ctx, VW, home, CAMP.house * T + 8 + ox, ground, home.window, 12, warm, pulse);
  const { smithy, market, menagerie, chapel } = BUILDINGS;
  buildingLight(ctx, VW, smithy, CAMP.smith * T + 8 + ox, ground, smithy.hearth, 16, warm, pulse);
  buildingLight(ctx, VW, market, CAMP.market * T + 8 + ox, ground, market.lamp, 10, warm, pulse);
  buildingLight(ctx, VW, menagerie, CAMP.shop * T + 8 + ox, ground, menagerie.lamp, 10, warm, pulse);
  buildingLight(ctx, VW, chapel, CAMP.church * T + 8 + ox, ground, chapel.window, 12, warm, pulse);
}
