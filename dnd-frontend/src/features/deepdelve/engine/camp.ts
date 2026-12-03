import { place } from "@features/deepdelve/engine/actors";
import type { Game, Station } from "@features/deepdelve/engine/model";
import { BEDROCK, OPEN } from "@features/deepdelve/engine/tiles";

export const CAMP = {
  W: 112,
  H: 10,
  ground: 8,
  lift: 5,
  christmas: 10,
  forge: 19,
  smith: 25,
  market: 31,
  shop: 42,
  house: 54,
  church: 67,
  ship: 91,
};

const CAMP_STATIONS = [
  { station: "lift", radius: 2 },
  { station: "christmas", radius: 2 },
  { station: "forge", radius: 2 },
  { station: "smith", radius: 2 },
  { station: "market", radius: 2 },
  { station: "shop", radius: 2 },
  { station: "house", radius: 3 },
  { station: "church", radius: 2 },
  { station: "ship", radius: 2 },
] as const satisfies readonly { station: Exclude<Station, "trader">; radius: number }[];

export function loadCamp(g: Game, now: number, home: boolean) {
  Object.assign(g, {
    camp: true,
    W: CAMP.W,
    H: CAMP.H,
    liftX: CAMP.lift,
    liftY: CAMP.ground - 1,
    depth: 1,
    info: g.depths[0],
  });
  g.map = Uint8Array.from({ length: CAMP.W * CAMP.H }, (_, i) => {
    const x = i % CAMP.W;
    return Math.floor(i / CAMP.W) >= CAMP.ground || x === 0 || x === CAMP.W - 1 ? BEDROCK : OPEN;
  });
  g.ladders = new Set();
  g.torches = new Set();
  g.holyTorches = new Set();
  g.seen = new Uint8Array(CAMP.W * CAMP.H).fill(1);
  g.dist = new Int16Array(CAMP.W * CAMP.H);
  g.carried = 0;
  g.monsters = [];
  g.bolts = [];
  g.trader = -1;
  g.boons = new Set();
  g.traps = [];
  g.embers = new Map();
  g.fuses = [];
  g.charges = [];
  g.oreBlasts.clear();
  g.crawledVeins.clear();
  g.veinCrawls.clear();
  g.bombArmed = false;
  g.spits = [];
  g.lobs = [];
  g.grab = null;
  g.motherlode = -1;
  g.startedAt = now;
  g.nextSpawn = Number.POSITIVE_INFINITY;
  place(g, home ? CAMP.house : g.liftX + 1);
}

export const stationAt = (g: Game, winter = false): Station | null => {
  const x = g.player.x;
  if (!g.camp) {
    if (atLift(g)) return "lift";
    const t = g.trader;
    return t >= 0 && Math.abs((t % g.W) - x) <= 2 && Math.abs(Math.floor(t / g.W) - g.player.y) <= 1 ? "trader" : null;
  }
  return (
    CAMP_STATIONS.find(
      ({ station, radius }) => (station !== "christmas" || winter) && Math.abs(x - CAMP[station]) <= radius,
    )?.station ?? null
  );
};

export const atLift = (g: Game) => g.player.y === g.liftY && Math.abs(g.player.x - g.liftX) <= 1;
