import { CAMP } from "@features/deepdelve/engine/camp";
import type { Game } from "@features/deepdelve/engine/model";
import { T } from "@features/deepdelve/engine/tiles";
import { projectFrame } from "@features/deepdelve/render/camera";
import { drawCamp } from "@features/deepdelve/render/camp";
import { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { drawCompanions } from "@features/deepdelve/render/companions";
import { drawDarkness } from "@features/deepdelve/render/darkness";
import type { DelverSprites } from "@features/deepdelve/render/delverSprites";
import { drawDwarf } from "@features/deepdelve/render/dwarf";
import { drawLights } from "@features/deepdelve/render/lighting";
import { drawMineFloor } from "@features/deepdelve/render/mineFloor";
import { drawMonsters } from "@features/deepdelve/render/monsters";
import { drawProjectiles } from "@features/deepdelve/render/projectiles";
import { snowfall } from "@features/deepdelve/render/scenery/winter";

export function createRenderer(
  canvas: HTMLCanvasElement,
  delverSprites: DelverSprites,
  overlay?: HTMLCanvasElement,
  calm = false,
) {
  const surface = new CanvasSurface(canvas, overlay);

  return (g: Game, winter = false) => {
    const frame = projectFrame(g, surface, calm);
    const { ox, oy, VW, VH, fxNow, camX, camY } = frame;
    let glints: number[] = [];
    if (g.camp) drawCamp(frame, surface, winter);
    else glints = drawMineFloor(frame, surface);

    drawMonsters(frame, surface);
    drawProjectiles(frame, surface);
    const dwarf = drawDwarf(frame, surface, delverSprites);
    drawCompanions(frame, surface);
    drawDarkness(frame, surface, dwarf, glints);
    drawLights(frame, surface, dwarf);
    if (g.camp && winter) snowfall(surface.ctx, fxNow, ox, CAMP.ground * T + oy, VW, VH, calm);

    for (const text of g.texts) {
      surface.write(text.text, text.x + ox, text.y + oy, text.color, Math.min(1, text.life / 300));
    }
    surface.flushText();
    return { camX: Math.round(camX), camY: Math.round(camY) };
  };
}
