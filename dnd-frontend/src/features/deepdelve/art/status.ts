import { type Grid, raster } from "@features/deepdelve/art/pixel";
import { BLESSINGS, YULETIDE_BLESSING } from "@features/deepdelve/domain/story";
import type { EffectKey } from "@features/deepdelve/engine/model";

const SHIELD_ROWS = ["..xxxx..", ".xbbbbx.", "xbBbbbbx", "xbBbbbbx", "xbbbbbbx", ".xbbbbx.", "..xbbx..", "...xx..."];

export const EFFECT_ART: Record<EffectKey, { name: string; does: string; color: string; grid: Grid }> = {
  shield: {
    name: BLESSINGS.shield.name,
    does: BLESSINGS.shield.blurb,
    color: "#8ab0ff",
    grid: raster(SHIELD_ROWS, {
      x: "#2a3050",
      b: "#6a8ad8",
      B: "#c8e0ff",
    }),
  },
  mossWard: {
    name: "Moss Ward",
    does: "The Moss Guardian's ward halves incoming damage.",
    color: "#8ff0b2",
    grid: raster(SHIELD_ROWS, { x: "#214238", b: "#4b9b77", B: "#bfffd1" }),
  },
  regen: {
    name: BLESSINGS.regen.name,
    does: BLESSINGS.regen.blurb,
    color: "#ff8aa8",
    grid: raster([".xx..xx.", "xrRxxrrx", "xRrrrrrx", "xrrrrrrx", ".xrrrrx.", "..xrrx..", "...xx...", "........"], {
      x: "#3a1018",
      r: "#e04a6a",
      R: "#ffb0c0",
    }),
  },
  glow: {
    name: BLESSINGS.glow.name,
    does: BLESSINGS.glow.blurb,
    color: "#ffe066",
    grid: raster(["...y....", ".y.y.y..", "..YYY...", "yYWWWYy.", "..YYY...", ".y.y.y..", "...y....", "........"], {
      y: "#c9a04a",
      Y: "#ffe066",
      W: "#ffffff",
    }),
  },
  christmas: {
    name: YULETIDE_BLESSING.name,
    does: YULETIDE_BLESSING.blurb,
    color: "#bce5b2",
    grid: raster(["...g....", "..ggg...", ".gGggg..", "..grg...", "gggGggg.", ".ggrgg..", "....b...", "...bbb.."], {
      g: "#489464",
      G: "#bce5b2",
      r: "#f0a360",
      b: "#98704a",
    }),
  },
  poison: {
    name: "Poisoned",
    does: "Venom in your blood. You lose health and nothing heals you until it wears off.",
    color: "#7ee05a",
    grid: raster(["...x....", "..xgx...", ".xgGgx..", ".xgggx..", "xgGgggx.", "xgggggx.", ".xgggx..", "..xxx..."], {
      x: "#14240e",
      g: "#5cbf3a",
      G: "#c8ff9a",
    }),
  },
  burn: {
    name: "Burning",
    does: "You're on fire and lose health every second.",
    color: "#ff8a2a",
    grid: raster(["...x....", "..xox...", "..xoox..", ".xoOox..", ".xoOOox.", "xoOYOox.", "xoOYYOx.", ".xxxxx.."], {
      x: "#3a160a",
      o: "#e0501a",
      O: "#ffa040",
      Y: "#fff3a0",
    }),
  },
  slow: {
    name: "Slowed",
    does: "Your swings are slower.",
    color: "#ded3e8",
    grid: raster(["x..x...x", ".x.x..x.", "..xXxx..", "xxXWXxxx", "..xXxx..", ".x.x..x.", "x..x...x", "........"], {
      x: "#8a829e",
      X: "#b7a8cf",
      W: "#ffffff",
    }),
  },
  chill: {
    name: "Frost chilled",
    does: "Frost slows walking, climbing, and swinging.",
    color: "#9fe6ff",
    grid: raster(["...b....", ".b.b.b..", "..bbb...", "bbbWbbb.", "..bbb...", ".b.b.b..", "...b....", "........"], {
      b: "#7cc8e8",
      W: "#ffffff",
    }),
  },
  grab: {
    name: "Grabbed",
    does: "Alternate left and right quickly to break free of the mimic.",
    color: "#ff916f",
    grid: raster(["........", ".xxxxxx.", "xrRrRrRx", "xRrRrRrx", "xRrRrRrx", "xrRrRrRx", ".xxxxxx.", "........"], {
      x: "#462018",
      r: "#ba533c",
      R: "#ffe3af",
    }),
  },
  root: {
    name: "Engulfed",
    does: "Stuck inside the cube. You can't move until it lets go.",
    color: "#9be07a",
    grid: raster(["........", "..xxxx..", ".xsssSx.", "xsSssssx", "xssssssx", "xssssssx", ".xxxxxx.", "........"], {
      x: "#1e3a18",
      s: "#6ab84a",
      S: "#d4ffb0",
    }),
  },
  dim: {
    name: "Lantern guttered",
    does: "A draft choked your lantern. You see less until it flares back up.",
    color: "#c9b8ff",
    grid: raster(["..xxxx..", "..x..x..", ".xxxxxx.", ".xyYYyx.", ".xyYYyx.", ".xyyyyx.", ".xxxxxx.", "........"], {
      x: "#2a2238",
      y: "#6a5a90",
      Y: "#c9b8ff",
    }),
  },
};
