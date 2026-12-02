import { isOpen, T } from "@features/deepdelve/engine/tiles";
import { SHARD_WARN_MS, type Trap, type TrapKey } from "@features/deepdelve/engine/traps";
import type { RenderFrame } from "@features/deepdelve/render/camera";
import { flickerPose, trapBasePose } from "@features/deepdelve/render/traps/poses";
import { drawTrapSprite } from "@features/deepdelve/render/traps/sprites";
import { drawVent } from "@features/deepdelve/render/traps/vents";

const BASE: Partial<Record<TrapKey, { height: number; color: string }>> = {
  spikes: { height: 15, color: "#ac9686" },
  tripwire: { height: 10, color: "#bda389" },
  magma: { height: 10, color: "#ed6a28" },
  bones: { height: 10, color: "#ddc7a2" },
  rune: { height: 10, color: "#c784ef" },
  shards: { height: 8, color: "#8299e2" },
};

function warnFloor(ctx: CanvasRenderingContext2D, frame: RenderFrame, index: number, reach: number, color: string) {
  const { g, ox, oy, fxNow } = frame;
  const col = index % g.W;
  const row = Math.floor(index / g.W);
  const y = (row + 1) * T + oy - 2;
  ctx.save();
  ctx.globalAlpha = 0.78 + Math.sin(fxNow / 80) * 0.18;
  ctx.fillStyle = color;
  for (let x = col - reach; x <= col + reach; x++) {
    if (!isOpen(g, x, row)) continue;
    const sx = x * T + ox + 2;
    ctx.fillRect(sx, y, T - 4, 1);
    ctx.fillRect(sx, y - 2, 1, 2);
    ctx.fillRect(sx + T - 5, y - 2, 1, 2);
  }
  ctx.restore();
}

function drawRockfall(ctx: CanvasRenderingContext2D, frame: RenderFrame, trap: Trap, x: number, floor: number) {
  const { g, fxNow, calm } = frame;
  if (trap.fireAt > g.now) {
    warnFloor(ctx, frame, trap.i, 1, "#ffc278");
    return;
  }
  const t = (g.now - trap.firedAt) / 360;
  if (t >= 1) return;
  const pose = flickerPose(fxNow, 110);
  ctx.save();
  ctx.globalAlpha = 1 - t;
  for (const lane of [-1, 0, 1]) {
    const sx = x + lane * T;
    const y = floor - (calm ? 13 : 25 - t * 24 + Math.abs(lane) * 3);
    drawTrapSprite(ctx, "tripwire", pose, sx, y, 13, 12);
  }
  ctx.restore();
}

function drawShardTarget(ctx: CanvasRenderingContext2D, frame: RenderFrame, trap: Trap) {
  const { g, ox, oy, calm, fxNow } = frame;
  const x = (trap.target % g.W + 0.5) * T + ox;
  const floor = (Math.floor(trap.target / g.W) + 1) * T + oy;
  const t = Math.max(0, Math.min(1, 1 - (trap.armedAt - g.now) / SHARD_WARN_MS));
  warnFloor(ctx, frame, trap.target, 0, "#d0e0ff");
  drawTrapSprite(ctx, "shards", 1, x, floor, T, 7);
  const y = floor - (calm ? 14 : 42 - t * t * 35);
  if (!drawTrapSprite(ctx, "shards", flickerPose(fxNow, 80), x, y, 11, 17)) {
    ctx.fillStyle = "#b5d9ff";
    ctx.fillRect(x - 1, y - 5, 2, 5);
  }
}

export function drawTraps(ctx: CanvasRenderingContext2D, frame: RenderFrame) {
  const { g, ox, oy, fxNow, VW, VH } = frame;
  const margin = 4 * T;
  for (const trap of g.traps) {
    if (!g.seen[trap.i]) continue;
    const x = (trap.i % g.W + 0.5) * T + ox;
    const floor = (Math.floor(trap.i / g.W) + 1) * T + oy;
    if (x < -margin || x > VW + margin || floor < -margin || floor > VH + margin) continue;
    if (drawVent(ctx, frame, trap, x, floor)) continue;

    const base = BASE[trap.key];
    const pose = trap.key === "magma" ? (Math.floor((fxNow + trap.phase) / 190) % 4) as 0 | 1 | 2 | 3
      : trapBasePose(trap, g.now);
    if (base && pose !== undefined && !drawTrapSprite(ctx, trap.key, pose, x, floor, T, base.height)) {
      ctx.fillStyle = base.color;
      ctx.fillRect(x - 5, floor - 2, 10, 2);
    }

    if (trap.key === "tripwire") drawRockfall(ctx, frame, trap, x, floor);
    else if (trap.key === "rune" && trap.fireAt > g.now) warnFloor(ctx, frame, trap.i, 2, "#f2a0ff");
    else if (trap.key === "shards" && trap.target >= 0) drawShardTarget(ctx, frame, trap);
  }
}
