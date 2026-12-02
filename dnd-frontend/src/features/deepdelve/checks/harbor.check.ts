// Self-check: bunx esbuild src/features/deepdelve/checks/harbor.check.ts --bundle --platform=node --tsconfig=tsconfig.app.json | node
import assert from "node:assert/strict";
import { drawHarborDock, drawHarborShore, drawHarborWater } from "@features/deepdelve/render/scenery/harborTerrain";

const canvasLayers: object[] = [];
const land = {} as HTMLCanvasElement;
const buildContext = {
  setTransform: () => undefined,
  createLinearGradient: () => ({ addColorStop: () => undefined }),
  fillRect: () => undefined,
  drawImage: () => undefined,
};
Object.defineProperty(globalThis, "document", {
  configurable: true,
  value: {
    createElement(tag: string) {
      assert.equal(tag, "canvas");
      const layer = { width: 0, height: 0, getContext: () => buildContext };
      canvasLayers.push(layer);
      return layer;
    },
  },
});

function frame(left: number, ground: number) {
  const layers: [object, number, number][] = [];
  let fills = 0;
  const ctx = {
    drawImage(layer: object, x: number, y: number) {
      layers.push([layer, x, y]);
    },
    fillRect() {
      fills++;
    },
  } as unknown as CanvasRenderingContext2D;

  drawHarborShore(ctx, left, ground, 535, 272, land);
  drawHarborWater(ctx, left, ground, 535, 1000);
  drawHarborDock(ctx, left, ground, 1000);
  return { layers, fills };
}

const standing = frame(37, 152);
const jumping = frame(35, 168);
assert.equal(canvasLayers.length, 3, "camera motion must reuse the prepared layers");
assert.deepEqual(
  standing.layers.map(([layer]) => layer),
  canvasLayers,
);
assert.deepEqual(
  jumping.layers,
  standing.layers.map(([layer, x, y]) => [layer, x - 2, y + 16]),
  "every layer must follow both axes of the camera",
);
assert.ok(jumping.fills < 200, "a jump must not redraw the shoreline column by column");

console.log("harbor cache checks passed");
