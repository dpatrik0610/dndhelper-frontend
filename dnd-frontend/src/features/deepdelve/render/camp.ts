import { FORGE_H, FORGE_LEVELS, FORGE_SPOTS, forgeSprite } from "@features/deepdelve/art/forge";
import { HOUSE_H, HOUSE_LEVELS, houseSprite } from "@features/deepdelve/art/house";
import { COIN } from "@features/deepdelve/art/materials";
import {
  captainSprite,
  gnomeSprite,
  merchantSprite,
  priestSprite,
  smithSprite,
  wickSprite,
} from "@features/deepdelve/art/npcs";
import { CAMP, stationAt } from "@features/deepdelve/engine/camp";
import type { Game } from "@features/deepdelve/engine/model";
import { T } from "@features/deepdelve/engine/tiles";
import type { CanvasSurface } from "@features/deepdelve/render/canvasSurface";
import { islandGround } from "@features/deepdelve/render/scenery/ground";
import { harbor } from "@features/deepdelve/render/scenery/harbor";
import { islandBack, islandNear, LANDMARKS } from "@features/deepdelve/render/scenery/island";
import { islandSky } from "@features/deepdelve/render/scenery/sky";
import { christmasTree } from "@features/deepdelve/render/scenery/winter";
import { cached, FINE } from "@features/deepdelve/render/sprites";

export function createCampBackdrop({ ctx, draw, drawFine, write }: CanvasSurface) {
  const label = (text: string, x: number, y: number, on: boolean) => write(text, x, y, on ? "#ffb347" : "#a59c8e");

  const forgeSmoke = (lv: number, cx: number, top: number, now: number) => {
    const fire = FORGE_LEVELS[lv - 1].look.fire;
    if (lv >= 3 && lv <= 7)
      for (let k = 0; k < 4; k++) {
        const p = (now / 2200 + k / 4) % 1;
        ctx.globalAlpha = (1 - p) * 0.35;
        ctx.fillStyle = "#968c96";
        ctx.fillRect(
          Math.round(cx - 1 + Math.sin(p * 5 + k) * 2 + p * 8),
          Math.round(top + FORGE_SPOTS.chimney - 2 - p * 22),
          2,
          2,
        );
      }
    for (let k = 0; k < Math.max(0, lv - 3); k++) {
      const p = (now / (1100 + k * 173) + k * 0.37) % 1;
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = p < 0.5 ? fire[2] : fire[1];
      const y = lv >= 3 ? top + FORGE_SPOTS.chimney - 2 : top + FORGE_SPOTS.mouth;
      ctx.fillRect(Math.round(cx + Math.sin(p * 7 + k * 2) * 4), Math.round(y - p * 18), 1, 1);
    }
    ctx.globalAlpha = 1;
  };

  const smithy = (cx: number, gy: number, now: number, on: boolean) => {
    ctx.fillStyle = "#3e3a40";
    ctx.fillRect(cx - 28, gy - 30, 48, 30);
    ctx.fillStyle = "#2e2a30";
    for (let r = 5; r < 30; r += 5) ctx.fillRect(cx - 28, gy - 30 + r, 48, 1);
    for (let r = 0; r < 6; r++)
      for (let k = (r % 2) * 5; k < 48; k += 10) ctx.fillRect(cx - 28 + k, gy - 30 + r * 5, 1, 5);
    for (let k = 0; k < 60; k++) {
      const top = gy - 41 + Math.floor(k / 6);
      ctx.fillStyle = Math.floor(k / 4) % 2 ? "#4a3a2e" : "#3a2c22";
      ctx.fillRect(cx - 33 + k, top, 1, 4);
      ctx.fillStyle = "#1e1612";
      ctx.fillRect(cx - 33 + k, top + 4, 1, 1);
    }
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx - 31, gy - 37, 3, 37);
    ctx.fillRect(cx + 22, gy - 32, 3, 32);
    ctx.fillRect(cx + 22, gy - 30, 9, 1);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(cx + 25, gy - 29, 1, 2);
    ctx.fillRect(cx + 30, gy - 29, 1, 2);
    const sway = Math.round(Math.sin(now / 800) * 0.6);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx + 24 + sway, gy - 27, 9, 7);
    ctx.fillStyle = "#c8ccd4";
    ctx.fillRect(cx + 26 + sway, gy - 26, 5, 2);
    ctx.fillRect(cx + 28 + sway, gy - 24, 1, 3);

    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(cx - 25, gy - 25, 18, 1);
    ctx.fillStyle = "#8a8e96";
    ctx.fillRect(cx - 23, gy - 24, 5, 2);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx - 21, gy - 22, 1, 7);
    ctx.fillStyle = "#c8ccd4";
    ctx.fillRect(cx - 15, gy - 24, 1, 9);
    ctx.fillStyle = "#c9a04a";
    ctx.fillRect(cx - 17, gy - 22, 5, 1);
    ctx.fillStyle = "#8a8e96";
    ctx.fillRect(cx - 11, gy - 24, 3, 4);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx - 10, gy - 20, 1, 5);

    ctx.fillStyle = "#4a3020";
    ctx.fillRect(cx - 25, gy - 6, 1, 6);
    ctx.fillRect(cx - 16, gy - 6, 1, 6);
    ctx.fillRect(cx - 25, gy - 6, 10, 1);
    ctx.fillStyle = "#8a8478";
    for (let dy = -4; dy <= 4; dy++) {
      const w = Math.round(Math.sqrt(16 - Math.min(16, dy * dy)));
      ctx.fillRect(cx - 20 - w, gy - 10 + dy, 2 * w + 1, 1);
    }
    ctx.fillStyle = "#5a564e";
    const spin = (now / 400) % (Math.PI * 2);
    ctx.fillRect(Math.round(cx - 20 + Math.cos(spin) * 3), Math.round(gy - 10 + Math.sin(spin) * 3), 1, 1);
    ctx.fillRect(cx - 20, gy - 10, 1, 1);

    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(cx + 12, gy - 9, 8, 9);
    ctx.fillStyle = "#3a3a40";
    ctx.fillRect(cx + 12, gy - 7, 8, 1);
    ctx.fillRect(cx + 12, gy - 3, 8, 1);
    ctx.fillStyle = "#3a6a8a";
    ctx.fillRect(cx + 13, gy - 9, 6, 1);

    const ax = cx + 1;
    const ay = gy - 9;
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(ax + 2, ay + 7, 7, 2);
    ctx.fillStyle = "#4a4c56";
    ctx.fillRect(ax + 1, ay + 5, 9, 2);
    ctx.fillRect(ax + 3, ay + 2, 5, 3);
    ctx.fillStyle = "#6a6c76";
    ctx.fillRect(ax, ay, 11, 2);
    ctx.fillRect(ax + 11, ay, 2, 1);
    ctx.fillStyle = "#a8aab4";
    ctx.fillRect(ax, ay, 11, 1);
    const p = (now % 1300) / 1300;
    const struck = p < 0.12;
    ctx.fillStyle = struck || Math.floor(now / 200) % 3 ? "#ff8a2a" : "#ffd23f";
    ctx.fillRect(ax + 4, ay - 1, 4, 1);

    drawFine(cached("smith", smithSprite), cx - 11, gy - 15);
    const hx = cx - 2;
    ctx.fillStyle = "#6b4423";
    if (struck) {
      for (let k = 0; k < 6; k++) ctx.fillRect(hx + k, gy - 5 - k, 1, 1);
      ctx.fillStyle = "#5a5c66";
      ctx.fillRect(hx + 5, gy - 13, 3, 3);
    } else {
      ctx.fillRect(hx, gy - 13, 1, 8);
      ctx.fillStyle = "#5a5c66";
      ctx.fillRect(hx - 2, gy - 16, 5, 3);
    }
    if (p < 0.25)
      for (let k = 0; k < 5; k++) {
        const t = p / 0.25;
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = k % 2 ? "#ffd23f" : "#ff8a2a";
        ctx.fillRect(Math.round(ax + 6 + (k - 2) * 3 * t), Math.round(ay - 2 - (4 + k) * t + 6 * t * t), 1, 1);
      }
    ctx.globalAlpha = 1;
    label("Thora's Smithy", cx - 4, gy - 48, on);
  };

  return (g: Game, ox: number, oy: number, VW: number, VH: number, flick: boolean, winter: boolean) => {
    const gy = CAMP.ground * T + oy;
    const near = stationAt(g, winter);
    islandSky(ctx, g.now, ox, gy, VW);
    islandBack(ctx, g.now, ox, gy, VW);
    islandGround(ctx, g.now, ox, gy, VW, VH, winter);
    islandNear(ctx, g.now, ox, gy, VW);
    harbor(ctx, g.now, ox, gy, VW, VH);
    if (winter) {
      const tx = CAMP.christmas * T + 8 + ox;
      christmasTree(ctx, tx, gy, VW);
      if (near === "christmas") label("Christmas calendar", tx, gy - 59, true);
    }
    const mx0 = CAMP.ship * T + 8 + ox;
    const morg = cached("captain", captainSprite);
    drawFine(
      morg,
      mx0 - 9,
      gy - morg.length / FINE - (Math.floor(g.now / 1500) % 6 === 0 ? 1 : 0),
      g.player.x > CAMP.ship,
    );
    label("Captain Morg", mx0, gy - 26, near === "ship");
    const px = (g.player.x + 0.5) * T;
    for (const l of LANDMARKS) if (Math.abs(px - l.x) < 26) label(l.name, l.x + ox, gy - l.y, false);

    const hx = CAMP.lift * T + 8 + ox - 15;
    ctx.fillStyle = "#050308";
    ctx.fillRect(hx + 4, gy, 22, VH - gy);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(hx, gy - 52, 3, 52);
    ctx.fillRect(hx + 27, gy - 52, 3, 52);
    ctx.fillRect(hx - 2, gy - 54, 34, 3);
    ctx.fillStyle = "#8a5a30";
    ctx.fillRect(hx + 10, gy - 62, 10, 10);
    ctx.fillStyle = "#3a2414";
    ctx.fillRect(hx + 13, gy - 59, 4, 4);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(hx + 7, gy - 51, 1, 50);
    ctx.fillRect(hx + 22, gy - 51, 1, 50);
    ctx.fillStyle = "#a8784a";
    ctx.fillRect(hx + 3, gy - 1, 24, 2);
    label("Lift", hx + 15, gy - 66, near === "lift");
    const wick = cached("wick", wickSprite);
    drawFine(wick, hx - 16, gy - wick.length / FINE - (Math.floor(g.now / 900) % 5 === 0 ? 1 : 0));
    if (near === "lift") write("Old Wick", hx - 10, gy - wick.length / FINE - 4, "#ffb347", 1, 6);

    const lv = g.forgeLevel;
    const ft = lv >= 7 ? Math.floor(g.now / 150) % 20 : 0;
    const forge = cached(`forge${lv}${flick}${ft}`, () => forgeSprite(lv, flick, ft));
    const fx = CAMP.forge * T + ox - FORGE_SPOTS.x + 1;
    const fy = gy - FORGE_H;
    draw(forge, fx, fy);
    forgeSmoke(lv, fx + FORGE_SPOTS.x, fy, g.now);
    label(
      "Forge",
      fx + FORGE_SPOTS.x,
      fy + (lv >= 3 ? FORGE_SPOTS.chimney - 8 : FORGE_SPOTS.hood - 4),
      near === "forge",
    );

    smithy(CAMP.smith * T + 8 + ox, gy, g.now, near === "smith");

    const sx = CAMP.shop * T + 8 + ox - 16;
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(sx, gy - 30, 2, 30);
    ctx.fillRect(sx + 30, gy - 30, 2, 30);
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 ? "#e8dcc0" : "#3d7a4a";
      ctx.fillRect(sx - 2 + k * 6, gy - 34, 6, 5);
    }
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(sx, gy - 10, 32, 3);
    drawFine(cached("gnome", gnomeSprite), sx + 10, gy - 15 - (Math.floor(g.now / 160) % 6 === 0 ? 1 : 0));
    label("Pip's Menagerie", sx + 16, gy - 38, near === "shop");

    const mx = CAMP.market * T + 8 + ox - 20;
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(mx, gy - 34, 2, 34);
    ctx.fillRect(mx + 38, gy - 34, 2, 34);
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k % 2 ? "#e8dcc0" : "#8a2a2a";
      ctx.fillRect(mx - 3 + k * 6, gy - 38, 6, 5);
      ctx.fillRect(mx - 3 + k * 6 + 1, gy - 33, 4, 1 + (k % 2));
    }
    drawFine(cached("merchant", merchantSprite), mx + 13, gy - 26 - (Math.floor(g.now / 1300) % 5 === 0 ? 1 : 0));
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(mx, gy - 12, 40, 3);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(mx + 2, gy - 9, 36, 9);
    for (const [cx, col] of [
      [mx + 4, "#c8743a"],
      [mx + 10, "#a9b0b5"],
      [mx + 28, "#f2c14e"],
    ] as const) {
      ctx.fillStyle = col;
      ctx.fillRect(cx, gy - 15, 5, 3);
      ctx.fillRect(cx + 1, gy - 16, 3, 1);
    }
    ctx.fillStyle = "#8a8e96";
    ctx.fillRect(mx + 34, gy - 22, 1, 10);
    ctx.fillRect(mx + 31, gy - 22, 7, 1);
    ctx.fillRect(mx + 30, gy - 19, 3, 1);
    ctx.fillRect(mx + 36, gy - 18, 3, 1);
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(mx + 40, gy - 31, 6, 1);
    draw(
      cached("coin", () => COIN),
      mx + 38,
      gy - 34,
    );
    label("Hesk's Market", mx + 20, gy - 42, near === "market");

    const hl = Math.max(1, Math.min(HOUSE_LEVELS.length, g.houseLevel));
    const spots = HOUSE_LEVELS[hl - 1].spots;
    const hx0 = CAMP.house * T + 8 + ox - spots.door;
    draw(
      cached(`house${hl}`, () => houseSprite(hl)),
      hx0,
      gy - HOUSE_H,
    );
    if (spots.smoke)
      for (let k = 0; k < 4; k++) {
        const p = (g.now / 2600 + k / 4) % 1;
        ctx.globalAlpha = (1 - p) * 0.3;
        ctx.fillStyle = "#968c96";
        ctx.fillRect(
          Math.round(hx0 + spots.smoke[0] + Math.sin(p * 5 + k) * 2 + p * 6),
          Math.round(gy - HOUSE_H + spots.smoke[1] - p * 20),
          2,
          2,
        );
      }
    ctx.globalAlpha = 1;
    label("Home", hx0 + spots.door, gy - HOUSE_H + spots.top - 6, near === "house");

    const cx = CAMP.church * T + 8 + ox;
    const bx = cx - 18;
    ctx.fillStyle = "#4a4458";
    ctx.fillRect(bx, gy - 30, 44, 30);
    ctx.fillStyle = "#3a3448";
    for (let r = 5; r < 30; r += 5) ctx.fillRect(bx, gy - 30 + r, 44, 1);
    for (let r = 0; r < 6; r++) for (let k = (r % 2) * 4; k < 44; k += 8) ctx.fillRect(bx + k, gy - 30 + r * 5, 1, 5);
    for (let k = 0; k < 12; k++) {
      ctx.fillStyle = k === 0 ? "#5a3a4a" : "#2e2030";
      ctx.fillRect(bx - 3 + 2 * k, gy - 31 - k, 50 - 4 * k, 1);
    }
    ctx.fillStyle = "#544e64";
    ctx.fillRect(bx - 6, gy - 60, 14, 60);
    ctx.fillStyle = "#3a3448";
    for (let r = 4; r < 60; r += 5) ctx.fillRect(bx - 6, gy - 60 + r, 14, 1);
    ctx.fillStyle = "#16121e";
    ctx.fillRect(bx - 3, gy - 55, 8, 9);
    const ring = Math.round(Math.sin(g.now / 500) * (near === "church" ? 1 : 0.4));
    ctx.fillStyle = "#c9a04a";
    ctx.fillRect(bx - 1 + ring, gy - 53, 4, 4);
    ctx.fillRect(bx - 2 + ring, gy - 50, 6, 1);
    for (let k = 0; k < 9; k++) {
      ctx.fillStyle = "#2e2030";
      ctx.fillRect(bx - 7 + k, gy - 61 - k, 16 - 2 * k, 1);
    }
    ctx.fillStyle = "#e8c060";
    ctx.fillRect(bx, gy - 75, 2, 7);
    ctx.fillRect(bx - 2, gy - 73, 6, 2);
    const rose = ["#c84a6a", "#4a8ac8", "#e8c060", "#6ac86a"];
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = dx * dx + dy * dy;
        if (d > 18) continue;
        ctx.fillStyle = d > 12 ? "#2a2234" : d < 2 ? "#fff3a0" : rose[(dx + 4 + (dy + 4) * 2) % 4];
        ctx.fillRect(cx + 4 + dx, gy - 21 + dy, 1, 1);
      }
    ctx.fillStyle = "#16121e";
    ctx.fillRect(cx + 1, gy - 11, 7, 11);
    ctx.fillRect(cx + 2, gy - 12, 5, 1);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(cx + 2, gy - 10, 5, 10);
    ctx.fillStyle = "#c9a04a";
    ctx.fillRect(cx + 5, gy - 6, 1, 1);
    drawFine(cached("priest", priestSprite), cx + 30, gy - 15 - (Math.floor(g.now / 1100) % 6 === 0 ? 1 : 0));
    label("Saltbell Chapel", cx + 4, gy - 80, near === "church");
  };
}
