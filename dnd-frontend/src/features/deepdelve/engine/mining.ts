import { itemName } from "@features/deepdelve/domain/gear";
import { critHit } from "@features/deepdelve/domain/progression";
import { burst, impact, say, sayOnce, scatterOre, tell } from "@features/deepdelve/engine/feedback";
import { feat } from "@features/deepdelve/engine/journal";
import type { Game } from "@features/deepdelve/engine/model";
import { blessed } from "@features/deepdelve/engine/playerEffects";
import { encumbered, hardCap, swing } from "@features/deepdelve/engine/playerMotion";
import { wakeMimic } from "@features/deepdelve/engine/spawning";
import {
  BEDROCK,
  cellAt,
  CHEST,
  DIAMOND_CELL,
  GEODE,
  GEODE_SHAPE,
  GEODE_SHELL,
  geodeCenter,
  GILDED_CHEST,
  hpOf,
  inMotherlode,
  IRON_CHEST,
  isChest,
  isOpen,
  LEDGER,
  MIMIC,
  minSwings,
  OPEN,
  oreOf,
  rand,
  SEAL,
  STONE,
  T,
} from "@features/deepdelve/engine/tiles";

export const SHOCK_FUSE_MS = 700;
const VEIN_CRAWL_MS = 300;
const PET_MINING_SPEED: Record<string, number> = { wisp: 1.1, fox: 1.25 };

export function hitCell(g: Game, x: number, y: number) {
  const p = g.player;
  const c = cellAt(g, x, y);
  if (c === OPEN || g.camp) return;
  if (c === BEDROCK) return sayOnce(g, "bedrock", "Solid bedrock. Nothing gets through that.");
  const pick = g.tiers.pickaxe;
  if (c === SEAL && pick < g.depth)
    return sayOnce(g, "seal", `Breaking the seal needs a ${itemName("pickaxe", g.depth)}`);
  if (g.now < p.nextSwing) return;
  const i = y * g.W + x;
  if (c === MIMIC) return wakeMimic(g, x, y);
  const crit = swing(g, false, PET_MINING_SPEED[g.pet?.key ?? ""] ?? 1);
  crack(g, i, crit, false);
  const splash = splashOf(g, i);
  for (const j of splash) crack(g, j, crit, true);
  if (crit && g.stats.chainCrit) chainSpark(g, i, splash);
  settle(g, i);
}

export const exposed = (g: Game, x: number, y: number) =>
  isOpen(g, x - 1, y) || isOpen(g, x + 1, y) || isOpen(g, x, y - 1) || isOpen(g, x, y + 1);

export function splashOf(g: Game, i: number) {
  if (!g.stats.wide) return [];
  const p = g.player;
  const cx = i % g.W;
  const cy = Math.floor(i / g.W);
  const side = cy === p.y || cy === p.y - 1;
  const fx = g.aimPoint.x - (cx + 0.5);
  const sx = side ? Math.sign(cx - p.x) || p.face : Math.abs(fx) > 0.05 ? Math.sign(fx) : p.face;
  const sy = side ? (cy === p.y ? -1 : 1) : cy > p.y ? 1 : -1;
  return [i + sx, i + sy * g.W, i + sx + sy * g.W].filter((j) => {
    const c = g.map[j];
    return Math.abs((j % g.W) - cx) <= 1 && j >= 0 && j < g.map.length && (c === STONE || oreOf(c) >= 0);
  });
}

function chainSpark(g: Game, i: number, splash: number[]) {
  const near = [i - 1, i + 1, i - g.W, i + g.W].filter((j) => {
    const c = g.map[j];
    return Math.abs((j % g.W) - (i % g.W)) <= 1 && !splash.includes(j) && (c === STONE || oreOf(c) >= 0);
  });
  if (!near.length) return;
  const j = near[Math.floor(rand() * near.length)];
  crack(g, j, true, true);
  const ax = ((i % g.W) + 0.5) * T;
  const ay = (Math.floor(i / g.W) + 0.5) * T;
  const bx = ((j % g.W) + 0.5) * T;
  const by = (Math.floor(j / g.W) + 0.5) * T;
  for (let k = 0; k <= 6; k++)
    g.parts.push({
      x: ax + ((bx - ax) * k) / 6,
      y: ay + ((by - ay) * k) / 6,
      vx: 0,
      vy: 0,
      life: 160 + k * 20,
      color: "#ffe066",
    });
}

function crack(g: Game, i: number, crit: boolean, splash: boolean) {
  const key = geodeCenter(g, i);
  const e = g.dmg.get(key) ?? { d: 0, s: 0, c: 0, t: 0 };
  e.t = g.now;
  const cap = Math.ceil(hpOf(g, g.map[i]) / minSwings(g.map[i], g.tiers.pickaxe, g.depth));
  e.d += crit ? Math.min(critHit(g.stats), cap * 2) : Math.min(g.stats.power, cap);
  e.s++;
  if (crit) e.c++;
  g.dmg.set(key, e);
  const cx = ((i % g.W) + 0.5) * T;
  const cy = (Math.floor(i / g.W) + 0.5) * T;
  burst(g, cx, cy, crit ? "#ffe066" : "#d6d0c4", splash ? 2 : crit ? 8 : 3);
  if (!splash) g.sfx.push(crit ? "crit" : "dig");
  if (crit && !splash) say(g, cx, cy - 6, "CRIT", "#ffe066", 600);
  if (crit && !splash) impact(g, cx, cy, "strike", 13);
}

function settle(g: Game, struck: number) {
  const target = geodeCenter(g, struck);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [i, e] of g.dmg) {
      const face = i === target ? struck : i;
      if (!exposed(g, face % g.W, Math.floor(face / g.W))) continue;
      const hp = hpOf(g, g.map[i]);
      if (e.d < hp) {
        if (e.d * 2 >= hp) warnVeinCrawl(g, i);
        continue;
      }
      breakCell(g, face, e);
      changed = true;
    }
  }
}

function warnVeinCrawl(g: Game, i: number) {
  const ore = oreOf(g.map[i]);
  if (ore < 0 || ore !== g.crawlOre || g.crawledVeins.has(i) || g.veinCrawls.has(i)) return;
  const x = i % g.W;
  const y = Math.floor(i / g.W);
  const target = [[x, y + 1], [x + 1, y], [x - 1, y], [x, y - 1]].find(([nx, ny]) => cellAt(g, nx, ny) === STONE);
  if (!target) return;
  const [nx, ny] = target;
  g.veinCrawls.set(i, { to: ny * g.W + nx, at: g.now + VEIN_CRAWL_MS });
  sayOnce(g, "arandur-crawl", "Arandur is crawling! Follow the green seam into the stone.", g.oreColors[ore]);
}

export function stepVeinCrawls(g: Game) {
  for (const [from, { to, at }] of g.veinCrawls) {
    if (g.now < at) continue;
    g.veinCrawls.delete(from);
    const ore = oreOf(g.map[from]);
    const hit = g.dmg.get(from);
    if (!hit || ore < 0 || ore !== g.crawlOre || g.map[to] !== STONE) continue;
    g.map[to] = g.map[from];
    g.map[from] = STONE;
    g.crawledVeins.add(to);
    const stoneHit = g.dmg.get(to);
    g.dmg.set(to, hit);
    if (stoneHit) g.dmg.set(from, stoneHit);
    else g.dmg.delete(from);
    const blasts = g.oreBlasts.get(from);
    if (blasts !== undefined) {
      g.oreBlasts.delete(from);
      g.oreBlasts.set(to, blasts);
    }
    g.pending.breaks.push({ i: from, s: hit.s, c: hit.c, crawlTo: to });
    burst(g, ((to % g.W) + 0.5) * T, (Math.floor(to / g.W) + 0.5) * T, g.oreColors[ore], 9);
  }
}

function echoVein(g: Game, from: number, c: number) {
  const seen = new Set([from]);
  const queue = [from];
  const hits: number[] = [];
  for (let head = 0; head < queue.length && hits.length < 3 && head < 40; head++) {
    const i = queue[head];
    for (const j of [i - 1, i + 1, i - g.W, i + g.W]) {
      if (seen.has(j) || g.map[j] !== c || Math.abs((j % g.W) - (i % g.W)) > 1) continue;
      seen.add(j);
      queue.push(j);
      if (hits.length < 3) hits.push(j);
    }
  }
  const color = g.oreColors[oreOf(c)];
  for (const j of hits) {
    for (let k = 0; k < minSwings(c, g.tiers.pickaxe, g.depth); k++) crack(g, j, false, true);
    burst(g, ((j % g.W) + 0.5) * T, (Math.floor(j / g.W) + 0.5) * T, color, 6, 1.4);
  }
}

export function breakCell(g: Game, face: number, e: { s: number; c: number } | null) {
  const i = geodeCenter(g, face);
  const c = g.map[i];
  g.dmg.delete(i);
  g.oreBlasts.delete(i);
  g.crawledVeins.delete(i);
  g.veinCrawls.delete(i);
  g.map[i] = OPEN;
  if (c === GEODE) {
    const x = i % g.W;
    const y = Math.floor(i / g.W);
    for (const [dx, dy] of GEODE_SHAPE) if (cellAt(g, x + dx, y + dy) === GEODE_SHELL) g.map[i + dy * g.W + dx] = OPEN;
  }
  if (e) g.pending.breaks.push({ i: face, s: e.s, c: e.c });
  const cx = ((i % g.W) + 0.5) * T;
  const cy = (Math.floor(i / g.W) + 0.5) * T;
  const ore = oreOf(c);
  const found = { [GEODE]: "geode", [GILDED_CHEST]: "gilded", [IRON_CHEST]: "iron", [CHEST]: "chest" }[c];
  if (found) feat(g, found);
  if (e || (c !== STONE && ore < 0))
    g.sfx.push(
      c === SEAL
        ? "seal"
        : c === GILDED_CHEST || c === DIAMOND_CELL
          ? "jackpot"
          : isChest(c)
            ? "chest"
            : c === GEODE
              ? "geode"
              : c === LEDGER
                ? "ledger"
                : ore >= 0
                  ? "ore"
                  : "break",
    );
  if (c === SEAL) {
    tell(g, "The seal cracks open…", "#ffd77a");
    burst(g, cx, cy, "#ffd77a", 24, 2.4);
    impact(g, cx, cy, "forge", 20, "#ffd77a");
  } else if (c === GILDED_CHEST) {
    tell(g, "A gilded chest!", "#fff0a0");
    burst(g, cx, cy, "#fff0a0", 40, 3.2);
    burst(g, cx, cy, "#ffd77a", 30, 2.4);
    impact(g, cx, cy, "treasure", 26);
  } else if (c === IRON_CHEST) {
    tell(g, "An iron-bound chest!", "#dfe3ea");
    burst(g, cx, cy, "#dfe3ea", 28, 2.6);
    impact(g, cx, cy, "treasure", 18, "#b4c7ed");
  } else if (c === CHEST) {
    tell(g, "Treasure!", "#ffd77a");
    burst(g, cx, cy, "#ffd77a", 22, 2.4);
    impact(g, cx, cy, "treasure", 14);
  } else if (c === GEODE) {
    tell(g, "The geode shatters!", "#c9a6ff");
    for (const color of ["#c9a6ff", "#7fe3ff", "#ff9ad5", "#ffffff"]) burst(g, cx, cy, color, 12, 2.8);
    impact(g, cx, cy, "treasure", 22, "#ca9cff");
  } else if (c === DIAMOND_CELL) {
    for (const color of ["#ffffff", "#c4f4ff", "#6cc6ea"]) burst(g, cx, cy, color, 20, 3);
    impact(g, cx, cy, "treasure", 26, "#89e2ff");
  } else if (c === LEDGER) {
    tell(g, "A ledger page!", "#f4e2b8");
    burst(g, cx, cy, "#f4e2b8", 18, 2.2);
    g.found = g.depth;
  } else if (ore >= 0) {
    const color = g.oreColors[ore];
    const hasRoom = g.carried < hardCap(g);
    burst(g, cx, cy, color, hasRoom ? 5 : 14, 2);
    if (e && ore === g.shockOre) {
      g.charges.push({ i, at: g.now + SHOCK_FUSE_MS });
      burst(g, cx, cy, "#bfe6ff", 10, 2.6);
      tell(g, "It's crackling! Get clear!", "#bfe6ff");
      g.sfx.push("crit");
    }
    if (g.stats.vein && e) echoVein(g, i, c);
    if (!g.richFound && inMotherlode(g, i)) {
      g.richFound = true;
      g.sfx.push("motherlode");
      feat(g, "motherlode");
      tell(g, "Motherlode!", color);
      burst(g, cx, cy, color, 50, 3.4);
      impact(g, cx, cy, "treasure", 28, color);
    }
    if (!hasRoom) {
      if (!g.warned.has("full")) {
        g.sfx.push("full");
        feat(g, "fullBag");
      }
      sayOnce(g, "full", "You can't carry another crumb. Head back to the lift.", "#ff8a6a");
    } else {
      scatterOre(g, cx, cy, color);
      if (e) say(g, cx, cy - 6, `+ ${g.oreNames[ore]}`, color);
      const was = encumbered(g);
      const amount = Math.floor(g.stats.yield) + (g.pet?.key === "ferret" ? 1 : 0) + (blessed(g, "christmas") ? 1 : 0);
      g.carried = Math.min(hardCap(g), g.carried + amount);
      if (!was && encumbered(g)) {
        g.sfx.push("full");
        sayOnce(g, "heavy", "Your satchel is overstuffed. You'll move slowly until you bank it.", "#ffb347");
      }
    }
  }
}
