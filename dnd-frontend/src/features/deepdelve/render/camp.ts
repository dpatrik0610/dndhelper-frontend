import groundUrl from "@features/deepdelve/assets/environment/saltbell/ground.webp";
import snowGroundUrl from "@features/deepdelve/assets/environment/saltbell/winter/ground.webp";
import { NPCS } from "@features/deepdelve/art/npcs";
import { CAMP, stationAt } from "@features/deepdelve/engine/camp";
import { T } from "@features/deepdelve/engine/tiles";
import { LANDMARKS } from "@features/deepdelve/render/buildings/landmarks";
import { drawStations } from "@features/deepdelve/render/buildings/stations";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { groundTile, islandGround } from "@features/deepdelve/render/scenery/ground";
import { drawHarborShore, SHORE } from "@features/deepdelve/render/scenery/harborTerrain";
import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";
import { harbor } from "@features/deepdelve/render/scenery/harbor";
import { islandBack, islandNear } from "@features/deepdelve/render/scenery/island";
import { islandSky } from "@features/deepdelve/render/scenery/sky";
import { drawChristmasTree } from "@features/deepdelve/render/scenery/winter";
import { drawNpc } from "@features/deepdelve/render/npcs";

const getGround = rasterTexture(groundUrl);
const getSnowGround = rasterTexture(snowGroundUrl);

export function drawCamp(frame: RenderFrame, surface: CanvasSurface, winter: boolean) {
  const { g, ox, oy, VW, VH, fxNow } = frame;
  const { ctx, write } = surface;
  const ground = CAMP.ground * T + oy;
  const near = stationAt(g, winter);
  islandSky(ctx, g.now, ox, ground, VW);
  islandBack(ctx, g.now, ox, ground, VW, fxNow);
  const tile = groundTile((winter ? getSnowGround() : undefined) ?? getGround());
  const coast = SHORE + ox;
  islandGround(ctx, tile, ox, ground, Math.min(VW, coast), VH);
  drawHarborShore(ctx, coast, ground, VW, VH, tile);
  islandNear(ctx, g.now, ox, ground, VW, fxNow);
  harbor(ctx, g.now, ox, ground, VW);

  if (winter) {
    const treeX = CAMP.christmas * T + 8 + ox;
    const top = drawChristmasTree(ctx, treeX, ground, VW, fxNow);
    if (near === "christmas") write("Christmas calendar", treeX, top - 5, "#ffb347");
  }

  const shipX = CAMP.ship * T + 8 + ox;
  if (shipX > -40 && shipX < VW + 40) {
    drawNpc(ctx, NPCS.morg, shipX, ground, VW, fxNow, g.player.x > CAMP.ship);
    write(NPCS.morg.name, shipX, ground - NPCS.morg.height - 5, near === "ship" ? "#ffb347" : "#a59c8e");
  }
  const playerX = (g.player.x + 0.5) * T;
  for (const landmark of LANDMARKS)
    if (Math.abs(playerX - landmark.x) < 26) write(landmark.name, landmark.x + ox, ground - landmark.y, "#a59c8e");

  drawStations(frame, surface, near);
}
