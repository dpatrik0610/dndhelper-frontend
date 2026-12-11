import { type Grid, raster } from "@features/deepdelve/art/pixel";

export type Enemy = {
  name: string;
  depth: number;
  threat: string;
  does: string;
  pal?: Record<string, string>;
  rows?: string[];
  duergar?: boolean;
};

const pad = (rows: string[], h = 16) => [...Array(Math.max(0, h - rows.length)).fill("................"), ...rows];

export const ENEMIES: Enemy[] = [
  {
    name: "Giant Rat",
    depth: 1,
    threat: "Pest",
    does: "It runs faster than you and zigzags on the way in. One or two good hits will usually kill it.",
    pal: { x: "#1c1410", b: "#6e5e50", B: "#93806c", p: "#d98c9a", e: "#ff3b3b" },
    rows: pad([
      "....xx..........",
      "...xpBx..xxxxx..",
      "..xBBBBxxBBBBBx.",
      ".xBeBBBBBBBBBBBx",
      "xpBBBBBbbbbbbbbx",
      ".xxbbbbbbbbbbbx.",
      "...xbbxxxxxbbxpp",
      "...xpx....xpx..p",
    ]),
  },
  {
    name: "Kobold Digger",
    depth: 2,
    threat: "Thief",
    does: "It can tunnel right through the rock. After it hits, it hops back out of pick range. Step in after it.",
    pal: { x: "#1c1410", R: "#b5482e", c: "#e8d8b0", y: "#ffd23f", m: "#9aa0a8", w: "#7a5030" },
    rows: pad([
      "..........xxxx..",
      "...x.x...xmmmmx.",
      "..xcxcx...xwx...",
      ".xRRRRRx..xwx...",
      "xRyRRRRRx.xwx...",
      "xRRRRRRRxxRx....",
      ".xxcRRRx.xRx....",
      "..xcRRRRRRx.....",
      "..xccRRRRx......",
      "..xccRRRx..xx...",
      "...xRRRRxxxRRx..",
      "...xRxxRx..xx...",
      "..xRx.xRx.......",
      "..xx..xx........",
    ]),
  },
  {
    name: "Cave Spider",
    depth: 3,
    threat: "Ambusher",
    does: "Drops from the ceiling. Its web slows your swings for a few seconds.",
    pal: { x: "#120c16", b: "#3a2a4a", B: "#5a4470", h: "#8a70a8", e: "#ff3355" },
    rows: pad([
      "......xxxx......",
      ".....xBhBBx.....",
      "..x.xBBBBBBx.x..",
      ".x.xxbBBBBbxx.x.",
      "x.x.xbbbbbbx.x.x",
      "x..xxeebbeexx..x",
      ".x.x.xbbbbx.x.x.",
      ".x.x..xbbx..x.x.",
      "x..x...xx...x..x",
      "x..x........x..x",
      "...x........x...",
    ]),
  },
  {
    name: "Skeleton Miner",
    depth: 4,
    threat: "Stubborn",
    does: "It pulls itself back together unless the last hit is a crit. If it spots you a few tiles away, it sometimes throws a small bomb. The blast chips the rock and hurts anyone nearby.",
    pal: { x: "#1c1410", b: "#e8e0cc", B: "#b8ac90", k: "#6a4a2c", y: "#ffd77a", r: "#ff5a3c" },
    rows: pad([
      "......xxxx......",
      ".....xkkkkx.....",
      "....xkkyykkx....",
      "....xxxxxxxx....",
      ".....xbbbbx.....",
      ".....xrbbrx.....",
      ".....xbBBbx.....",
      "......xbxbx.....",
      "....xxxbbxxx....",
      "...xb.xbbx.bx...",
      "...xb.xBBx.bx...",
      "..xbx.xbbx.xbx..",
      ".....xb..bx.....",
      ".....xb..bx.....",
      "....xbb..bbx....",
    ]),
  },
  {
    name: "Magma Mephit",
    depth: 5,
    threat: "Volatile",
    does: "It flits around the tunnel and explodes when killed. Back away before the blast, then pick up any ore it knocked loose.",
    pal: { x: "#1a0a06", s: "#3a2a2a", d: "#6a1a0a", m: "#d2451e", l: "#ff8a2a", h: "#ffd166", y: "#fff3a0" },
    rows: pad([
      "..x..........x..",
      ".xsx..xxxx..xsx.",
      ".xssxxmlmmxxssx.",
      "..xssxlhlmmxssx.",
      "...xsxmyymmxsx..",
      "....xxmllmmxx...",
      ".....xmhhmdx....",
      "....xmmllmmdx...",
      "...xmxmlmdxmx...",
      "...xx.xmmdx.xx..",
      "......xddx......",
      ".....xmx.xmx....",
      ".....xx..xx.....",
      "................",
    ]),
  },
  {
    name: "Duergar Raider",
    depth: 6,
    threat: "Bruiser",
    does: "A grey dwarf that vanishes and reappears to swing. Its psionic ward blocks steel. Two firebolts break it.",
    duergar: true,
  },
  {
    name: "Salamander",
    depth: 7,
    threat: "Scorcher",
    does: "Both its bite and the embers it leaves behind can set you on fire. About half drop a Magma Core for Cinderite gear.",
    pal: { x: "#1a0806", d: "#7a1c10", m: "#c8381c", l: "#f26b2a", h: "#ffb347", f: "#ffd23f", y: "#fff3a0" },
    rows: pad([
      "..xxx...........",
      ".xlhlx.f.f......",
      "xlyllmxff.......",
      "xmmllmmx........",
      ".xxmlmmx........",
      "...xmlmx........",
      "...xmlmmx....xx.",
      "...xmmlmmxxxxlhx",
      "....xmmllmmmlmx.",
      ".....xxmmmmmmx..",
      ".......xxxxxx...",
    ]),
  },
  {
    name: "Gelatinous Cube",
    depth: 8,
    threat: "Engulfer",
    does: "It moves slowly. If it hits you, it holds you inside for a second. A dead cube splits into two smaller cubes, which split again. The smallest ones can shove you without dealing damage.",
    pal: { Q: "#7fe6a0cc", q: "#4fc77a66", b: "#efe6d0", x: "#24402e", y: "#ffd23f" },
    rows: pad([
      ".QQQQQQQQQQQQQQ.",
      ".QqqqqqqqqqqqqQ.",
      ".QqqqqqqqqqqqqQ.",
      ".QqqbbbqqqqqqqQ.",
      ".QqqbxbqqqqqqqQ.",
      ".QqqbbbqqqqyqqQ.",
      ".QqqqbqqqqqqqqQ.",
      ".QqqqqqqqqqqqqQ.",
      ".QqqqqqqbqqqbqQ.",
      ".QqqqqqqqbbbqqQ.",
      ".QqqyqqqbqqqbqQ.",
      ".QqqqqqqqqqqqqQ.",
      ".QQQQQQQQQQQQQQ.",
    ]),
  },
  {
    name: "Xorn",
    depth: 9,
    threat: "Ore-eater",
    does: "Watch the rock around you. A Xorn can move right through it. Its hide blocks a quarter of normal hits, crits ignore its hide, and fire deals half damage.",
    pal: { x: "#14100c", s: "#6b5a4a", S: "#8f7a63", d: "#3f342b", e: "#ffd23f", t: "#e8e0cc", m: "#2a1010" },
    rows: pad([
      ".....xxxxxx.....",
      "....xtmtmtmx....",
      "...xSxtmtmtxSx..",
      "..xSSSxxxxxSSSx.",
      ".xSSeSSSeSSSeSx.",
      "xsxSSSSSSSSSSxsx",
      "xsxSSsSSSsSSSxsx",
      "xsxsSSsSSSsSsxsx",
      ".xxsssSSsssSsxx.",
      "..xssdssssdssx..",
      "...xddssssddx...",
      "...xxdxxxxdxx...",
      "...xdx.xdx.xdx..",
      "...xx..xx..xx...",
    ]),
  },
  {
    name: "Star Golem",
    depth: 10,
    threat: "Guardian",
    does: "The golem grew from the fallen star. Every few seconds it raises its fists for a floor slam that reaches three tiles. Jump over the shockwave or stagger the golem before the blow.",
    pal: { x: "#0c1030", c: "#3d5bd6", C: "#7f9cff", h: "#d8e4ff", y: "#fff7d0" },
    rows: pad([
      "......xxxx......",
      ".....xChCCx.....",
      ".....xCyyCx.....",
      "......xccx......",
      "..xxxxxCCxxxxx..",
      ".xCCxcCCCCcxCCx.",
      ".xChxcCyyCcxhCx.",
      ".xCCxcCyyCcxCCx.",
      ".xccxxcCCcxxccx.",
      "..xx.xcccccx.xx.",
      ".....xccxccx....",
      ".....xcCxCcx....",
      ".....xccxccx....",
      "....xCCx.xCCx...",
      "....xxxx.xxxx...",
    ]),
  },
  {
    name: "Chest Mimic",
    depth: 4,
    threat: "Mini-boss",
    does: "It looks like a treasure chest until it moves. Only fire hurts it, and it drops plenty of treasure when killed.",
    pal: {
      x: "#1c1410",
      W: "#a8784a",
      w: "#7d5433",
      g: "#c9a04a",
      y: "#ffd77a",
      d: "#4a3020",
      t: "#efeadf",
      E: "#ffe066",
      r: "#5a0f1a",
      R: "#d0405a",
    },
    rows: pad([
      "..xxxxxxxxxxxx..",
      ".xWWWWWWWWWWWWx.",
      "xWwwEwwwwwwEwwWx",
      "xggggggggggggggx",
      "xtxtxtxtxtxtxtxx",
      "xrrrrrrrrrrrrrrx",
      "xrrrrrRRRRrrrrrx",
      "xrrrrRRRRRRrrrrx",
      "xtxtxtxtxtxtxtxx",
      "xggggggyyggggggx",
      "xwwwwwwwwwwwwwwx",
      "xddddddddddddddx",
      "xxxxxxxxxxxxxxxx",
      ".xdx.......xdx..",
      ".xx.........xx..",
    ]),
  },
];

export const ELEMENTAL: Enemy = {
  name: "Fire Elemental",
  depth: 7,
  threat: "Firestorm",
  does: "This column of fire drifts on hot drafts. It breathes a jet three tiles long that knocks you back, sets you alight and leaves embers where it lands. Your fire attacks can't hurt it.",
  pal: {
    x: "#2a0804",
    r: "#b8301a",
    o: "#f26b2a",
    y: "#ffb347",
    w: "#fff3a0",
    e: "#3a0a04",
    s: "#c8a890",
    S: "#8a6a5a",
  },
  rows: [
    ".......y........",
    "....y..oy...y...",
    "...yo.yooy.yo...",
    "...oryowoor.or..",
    "..yorowwwoory...",
    "..oroewwweoro...",
    "..rooowwwooor...",
    "...rroowoorr....",
    "....rroooorr....",
    "..s..xrorrx..s..",
    ".sSs..xrrx..sS..",
    "...SssSrrSssS...",
    ".....SsrsSs.....",
    "...sSsSrSs......",
    "......SsS.......",
    ".......s........",
  ],
};

export const WYRM: Enemy = {
  name: "Ashen Wyrm",
  depth: 9,
  threat: "Mini-boss",
  does: "This rare dragon lives in a large cavern in the Deep Forge or below. Watch for its bite and fire breath. It's immune to fire and knockback.",
};

export const wyrmSprite = (flap: boolean): Grid => {
  const W = 72;
  const H = 56;
  const k = Array.from({ length: H }, () => Array<string>(W).fill("."));
  const put = (x: number, y: number, c: string) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px >= 0 && py >= 0 && px < W && py < H) k[py][px] = c;
  };
  const oval = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) put(x, y, c);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, w: number, c: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1;
    for (let i = 0; i <= n; i++) oval(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w / 2, w / 2, c);
  };
  const tri = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: string) => {
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    for (let y = Math.min(ay, by, cy); y <= Math.max(ay, by, cy); y++)
      for (let x = Math.min(ax, bx, cx); x <= Math.max(ax, bx, cx); x++) {
        const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area;
        const v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area;
        if (u >= 0 && v >= 0 && u + v <= 1) put(x, y, c);
      }
  };
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c);
  };
  const tip = flap ? 16 : 3;
  tri(34, 32, 12, tip, 48, tip + 6, "m");
  tri(34, 32, 4, tip + 14, 12, tip, "m");
  line(34, 32, 12, tip, 2, "w");
  line(34, 32, 4, tip + 14, 2, "w");
  line(34, 32, 48, tip + 6, 2, "w");
  box(22, 44, 6, 10, "d");
  box(40, 44, 6, 10, "d");
  line(18, 40, 8, 47, 6, "b");
  line(8, 47, 2, 42, 3, "b");
  tri(0, 36, 5, 40, 1, 43, "h");
  oval(32, 38, 18, 10, "b");
  oval(33, 43, 13, 4, "y");
  for (let x = 18; x <= 44; x += 5) line(x, 29, x - 2, 24, 1, "h");
  line(44, 34, 56, 21, 9, "b");
  line(47, 39, 58, 25, 3, "y");
  oval(59, 17, 8, 6, "b");
  box(60, 15, 11, 6, "b");
  line(58, 22, 70, 21, 1, "d");
  line(55, 12, 49, 3, 2, "h");
  line(59, 11, 56, 2, 2, "h");
  put(61, 14, "e");
  put(62, 14, "e");
  put(62, 13, "e");
  put(70, 16, "f");
  box(26, 46, 5, 9, "b");
  box(44, 46, 5, 9, "b");
  for (const x of [26, 28, 30, 44, 46, 48]) put(x, 55, "h");
  const rows = k.map((row, y) =>
    row
      .map((c, x) =>
        c !== "."
          ? c
          : [k[y - 1]?.[x], k[y + 1]?.[x], row[x - 1], row[x + 1]].some((n) => n && n !== "." && n !== "x")
            ? "x"
            : ".",
      )
      .join(""),
  );
  return raster(rows, {
    x: "#140808",
    b: "#4a2226",
    d: "#2e1416",
    y: "#c8783a",
    m: "#6a2228",
    w: "#2a1012",
    e: "#ffe066",
    h: "#d8ccb8",
    f: "#ff8a2a",
  });
};

const DUERGAR = [
  "................",
  "......h....h....",
  ".....ohoooohoo..",
  "....ohllmmmmdo..",
  "...oooooooooooo.",
  "....xssssssx....",
  "....xsessesx....",
  "....xSssssSx....",
  "...xrrsSSsrrx...",
  "...xrRrrrrRrx...",
  ".xxuxrRrrRrxuxx.",
  "xuUuuxrRRrxuuUux",
  "xuUuuuxrrxuuuUux",
  "xsxuUuuxxuuUuxsx",
  "xssxkkkkkkkkxssx",
  ".xxxuUuuuuUuxxx.",
  "...xuuuxxuuux...",
  "...xkkkx.xkkkx..",
  "..xkKkkx.xkKkkx.",
  "..xxxxxx.xxxxxx.",
];

const DUERGAR_PAL = {
  x: "#1c1410",
  s: "#8f9098",
  S: "#62636c",
  r: "#34323a",
  R: "#1e1c22",
  u: "#4a3a44",
  U: "#6a5260",
  k: "#2a2226",
  K: "#3d3238",
  e: "#ff3030",
  o: "#101016",
  d: "#2c2c36",
  m: "#4a4a58",
  l: "#6e6e80",
  h: "#9a9aae",
};

const MAGMA_WORM_PAL = { x: "#361314", d: "#81251c", m: "#cf4422", l: "#ff7934", h: "#ffba55", w: "#fff1ad" };

export const MAGMA_WORM_SEGMENT = raster(
  [
    "..................",
    ".....xxxxxxxx.....",
    "...xxddmmmmddxx...",
    ".xxddmmllhmmdddxx.",
    "xddmmllhwlmmdddmdx",
    "xdmmllhhlmmddmmmdx",
    "xdmmlhlmdddmmllmdx",
    "xddmllmdddmlhllmdx",
    ".xxdddmdmlllmmxx..",
    "...xxdddddddxx....",
    ".....xxxxxxx......",
    "..................",
  ],
  MAGMA_WORM_PAL,
);

export const RARE: Record<number, Enemy> = {
  3: {
    name: "Venom Spider",
    depth: 3,
    threat: "Rare · Poisoner",
    does: "A rare green cave spider. Its bite poisons you for 5 seconds. You lose health and can't heal until it wears off.",
    pal: { x: "#0c160c", b: "#2f5a2a", B: "#4f8a3a", h: "#9ae05a", e: "#e8ff4a" },
    rows: ENEMIES[2].rows,
  },
  4: {
    name: "Zombie Miner",
    depth: 4,
    threat: "Rare · Necrotic",
    does: "This rare miner's attack spreads rot up to 2 tiles away. Back up farther than you would for a bite. Like a skeleton, it gets back up unless you finish it with a crit.",
    pal: { x: "#141a10", b: "#8aa86a", B: "#5e7a48", k: "#4a3a2a", y: "#9a8a5a", r: "#c86aff" },
    rows: ENEMIES[3].rows,
  },
  6: {
    name: "Undead Duergar",
    depth: 6,
    threat: "Rare · Life Drainer",
    does: "It fights alone with no psionic ward. Its green aura drains your life to heal it. Step outside the ring to escape the drain. Holy torchlight burns it.",
    duergar: true,
    pal: { ...DUERGAR_PAL, s: "#a8bdb0", S: "#536b61", e: "#d188ff", u: "#373243", U: "#625575" },
  },
  7: {
    name: "Magma Worm",
    depth: 7,
    threat: "Rare · Burrower",
    does: "It wanders through solid rock and sets you on fire if its body touches you.",
    pal: MAGMA_WORM_PAL,
    rows: [
      "..................",
      ".......xxxx.......",
      ".....xxddllxxx....",
      "...xxddmllhhhxx...",
      ".xxddmllhwlmhhx...",
      "xddmmllhhmwwlhxx..",
      "xdmmllhlmdllmmmx..",
      "xdmllhmddmmmlmxxx.",
      "xddlmddmmmxwxmx...",
      "xdddmmmmmxxxwx....",
      ".xxddmmmmdmxx.....",
      "...xxddddxx.......",
      ".....xxxxx........",
      "..................",
    ],
  },
};

export const enemySprite = (e: Enemy): Grid =>
  e.duergar ? raster(DUERGAR, e.pal ?? DUERGAR_PAL) : raster(e.rows ?? [], e.pal ?? {});
