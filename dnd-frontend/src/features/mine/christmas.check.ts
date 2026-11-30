// Self-check: bunx esbuild src/features/mine/christmas.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { christmasDay } from "@features/mine/christmas";

const startsAt = Date.UTC(2026, 11, 1);
const calendar = { startsAt, serverNow: startsAt, gifts: Array<number>(25).fill(5), claimed: [] };
assert.equal(christmasDay(undefined, startsAt), 0);
assert.equal(christmasDay(calendar, startsAt - 1), 0);
assert.equal(christmasDay(calendar, startsAt), 1);
assert.equal(christmasDay(calendar, Date.UTC(2026, 11, 2)), 2);
assert.equal(christmasDay(calendar, Date.UTC(2026, 11, 25, 23, 59, 59, 999)), 25);
assert.equal(christmasDay(calendar, Date.UTC(2026, 11, 26)), 0);
console.log("Christmas calendar dates ok");
