// Self-check: bunx esbuild src/features/deepdelve/checks/christmas.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import { christmasDay, christmasGiftText } from "@features/deepdelve/domain/christmas";
import { snowfall } from "@features/deepdelve/render/scenery/winter";
import assert from "node:assert/strict";

const startsAt = Date.UTC(2026, 11, 1);

const calendar = { startsAt, serverNow: startsAt, gifts: Array<number>(25).fill(5), claimed: [] };

assert.equal(christmasDay(undefined, startsAt), 0);

assert.equal(christmasDay(calendar, startsAt - 1), 0);

assert.equal(christmasDay(calendar, startsAt), 1);

assert.equal(christmasDay(calendar, Date.UTC(2026, 11, 2)), 2);

assert.equal(christmasDay(calendar, Date.UTC(2026, 11, 25, 23, 59, 59, 999)), 25);

assert.equal(christmasDay(calendar, Date.UTC(2026, 11, 26)), 0);

console.log("Christmas calendar dates ok");

const rewards = {
  ...calendar,
  gifts: calendar.gifts.map((_, i) => (i === 24 ? 10_000 : 1000)),
  bonusGifts: { 5: { copper: 1000 }, 25: { platinum: 1000, diamond: 1 } },
  blessingDay: 3,
};

const ores = [
  { key: "copper", name: "Copper" },
  { key: "platinum", name: "Platinum" },
];

assert.equal(christmasGiftText(rewards, 5, ores), "1,000 coins, 1,000 Copper");

assert.equal(christmasGiftText(rewards, 25, ores), "10,000 coins, 1,000 Platinum, 1 diamond");

assert.equal(christmasGiftText(rewards, 3, ores), "1,000 coins, six-hour Yuletide Blessing");

const flakesAt = (time: number, ground: number, calm = false) => {
  const flakes: { x: number; y: number }[] = [];
  const ctx = {
    fillStyle: "",
    globalAlpha: 1,
    fillRect: (x: number, y: number) => {
      flakes.push({ x, y });
    },
  };
  snowfall(ctx, time, 0, ground, 384, 240, calm);
  return flakes;
};

const grounded = flakesAt(1200, 136);

const jumping = flakesAt(1200, 152);

assert.ok(grounded.length > 0);

assert.deepEqual(
  jumping.filter(({ y }) => y < 136),
  grounded,
  "moving the floor reveals flakes without moving them",
);

assert.notDeepEqual(flakesAt(1400, 136), grounded, "snow keeps falling with time");

assert.deepEqual(flakesAt(1400, 136, true), flakesAt(1200, 136, true), "reduced motion keeps the flakes still");

console.log("Christmas snowfall camera checks ok");
