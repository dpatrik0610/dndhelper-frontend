import { type Grid, raster } from "@features/deepdelve/art/pixel";

const CHEST_PAL = { x: "#1c1410", W: "#a8784a", w: "#7d5433", g: "#c9a04a", y: "#ffd77a", d: "#4a3020", t: "#efeadf" };

const CHEST_LID = ["..xxxxxxxxxxxx..", ".xWWWWWWWWWWWWx.", "xWwwwwwwwwwwwwWx", "xwwwwwwwwwwwwwwx"];

const CHEST_BOX = [
  "xggggggyyggggggx",
  "xwwwwwwyywwwwwwx",
  "xwwwwwwwwwwwwwwx",
  "xgwwwwwwwwwwwwgx",
  "xgwwwwwwwwwwwwgx",
  "xddddddddddddddx",
  "xxxxxxxxxxxxxxxx",
];

const CHEST_TIERS = [
  CHEST_PAL,
  { ...CHEST_PAL, W: "#9aa1ab", w: "#5d636d", g: "#2e3238", d: "#23262b" },
  { ...CHEST_PAL, W: "#ffe27a", w: "#d9a536", g: "#fff6c8", y: "#ffffff", d: "#8a5a14" },
];

export const chestSprite = (tier = 0): Grid => raster([...CHEST_LID, ...CHEST_BOX], CHEST_TIERS[tier]);

export const potionSprite = (): Grid =>
  raster(["..xxxx..", "...xx...", "..xccx..", ".xrrrrx.", "xrRrrrrx", "xrrrrrrx", ".xrrrrx.", "..xxxx.."], {
    x: "#1c1410",
    c: "#b98a52",
    r: "#c0303a",
    R: "#ff8a8a",
  });

const paper = (p: string, P: string, o: string, O: string): Grid =>
  raster([".xxxxxx.", "xPppppPx", ".xpoopx.", ".xpOopx.", ".xpoopx.", ".xppppx.", "xPppppPx", ".xxxxxx."], {
    x: "#1c1410",
    p,
    P,
    o,
    O,
  });

export const greaterPotionSprite = (): Grid =>
  raster(["..xyyx..", "...xx...", "..xccx..", ".xrrrrx.", "xrRrrrrx", "xrrrSrrx", ".xrrrrx.", "..xxxx.."], {
    x: "#1c1410",
    y: "#e8c060",
    c: "#e8c060",
    r: "#9a1a5a",
    R: "#ff9ad5",
    S: "#ffe066",
  });

export const scrollSprite = (big = false): Grid =>
  big ? paper("#f0c8a0", "#b8402a", "#e0301a", "#ff8a2a") : paper("#f4e2b8", "#c9b07a", "#ff8a2a", "#ffe066");

export const bombSprite = (): Grid =>
  raster(["......y.", ".....o..", "....x...", "..xxxx..", ".xkKkkx.", ".xKkkkx.", ".xkkkkx.", "..xxxx.."], {
    y: "#fff3a0",
    o: "#ff8a2a",
    x: "#1c1410",
    k: "#3a3a48",
    K: "#8a8aa0",
  });

export const reviveScroll = (): Grid => paper("#fbf4dc", "#c9a04a", "#ffe066", "#ffffff");

export const recallScroll = (): Grid => paper("#dfe8f4", "#5a7ab0", "#4aa8ff", "#c8f0ff");

export const chartSprite = (): Grid =>
  raster(["xxxxxxx.", "xpPppPpx", "xpppxppx", "xpPpppPx", "xppxpppx", "xPppprPx", "xppppppx", ".xxxxxxx"], {
    x: "#3a2a1a",
    p: "#e8d3a0",
    P: "#b8945a",
    r: "#d2451e",
  });

export const oilSprite = (): Grid =>
  raster(["...kk...", "...xx...", "..xyyx..", ".xyYyyx.", "xyyyyyyx", "xyyooyyx", ".xyyyyx.", "..xxxx.."], {
    k: "#6b4423",
    x: "#2a1c10",
    y: "#e0a030",
    Y: "#fff0a0",
    o: "#b8701a",
  });
