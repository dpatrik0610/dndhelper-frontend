// Self-check: bunx esbuild src/features/deepdelve/checks/buildingAnimations.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import {
  chapelBell,
  chimneySmoke,
  hammerStrike,
  hangingSign,
  hearthFire,
} from "@features/deepdelve/render/buildings/animations";

function paint(draw: (ctx: CanvasRenderingContext2D) => void) {
  const calls: { color: string; alpha: number; rect: number[] }[] = [];
  const ctx = {
    fillStyle: "",
    globalAlpha: 1,
    fillRect(...rect: number[]) {
      calls.push({ color: this.fillStyle, alpha: this.globalAlpha, rect });
    },
  };
  draw(ctx as unknown as CanvasRenderingContext2D);
  assert.equal(ctx.globalAlpha, 1, "building effects restore opacity");
  return calls;
}

const sign = (ctx: CanvasRenderingContext2D, x: number, y: number, now: number) =>
  hangingSign(ctx, x, y, now, "#eed474");

for (const effect of [chapelBell, chimneySmoke, hammerStrike, hearthFire, sign]) {
  const frame = (now: number) => paint((ctx) => effect(ctx, 10, 10, now));
  assert.notDeepEqual(frame(0), frame(350), effect.name);
}

const starfire = paint((ctx) => hearthFire(ctx, 10, 10, 0, true));
const ember = paint((ctx) => hearthFire(ctx, 10, 10, 0));
const warm = new Set(ember.map(({ color }) => color));
assert.ok(
  starfire.every(({ color }) => !warm.has(color)),
  "star forges use their own flame palette",
);
