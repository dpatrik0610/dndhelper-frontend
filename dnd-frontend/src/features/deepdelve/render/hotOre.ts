export function drawHotOreSparks(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, seed: number) {
  for (let k = 0; k < 3; k++) {
    const period = 900 + k * 130;
    const t = ((now + (seed * 3 + k) * 7919) % period) / period;
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = t < 0.4 ? "#ffd23f" : "#ff7a2a";
    ctx.fillRect(Math.round(x + Math.sin(t * 7 + k * 2 + seed) * 3), Math.round(y - t * 14), 1, 1);
  }
  ctx.globalAlpha = 1;
}
