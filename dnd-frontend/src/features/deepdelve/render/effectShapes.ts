export const TURN = Math.PI * 2;

export function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rgb: readonly number[],
  alpha: number,
) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  const color = rgb.join(",");
  light.addColorStop(0, `rgba(${color},${alpha})`);
  light.addColorStop(0.55, `rgba(${color},${alpha * 0.85})`);
  light.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function spark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.fillRect(px - size, py, size * 2 + 1, 1);
  ctx.fillRect(px, py - size, 1, size * 2 + 1);
}

export function strokeArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  tilt = 0,
  start = 0,
  end = start + TURN,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, tilt, start, end);
  ctx.stroke();
}

export function drawFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  lean: number,
) {
  ctx.fillStyle = "#ff641f";
  ctx.beginPath();
  ctx.moveTo(x - width, y);
  ctx.bezierCurveTo(x - width * 1.4, y - height * 0.6, x + lean * 0.8, y - height * 0.45, x + lean, y - height);
  ctx.bezierCurveTo(x + lean + width * 0.8, y - height * 0.56, x + width * 1.5, y - height * 0.24, x + width, y);
  ctx.fill();

  ctx.fillStyle = "#ffe38c";
  ctx.beginPath();
  ctx.moveTo(x - width * 0.52, y);
  ctx.quadraticCurveTo(x - width * 0.45, y - height * 0.27, x + lean * 0.55, y - height * 0.56);
  ctx.quadraticCurveTo(x + width * 0.68, y - height * 0.22, x + width * 0.5, y);
  ctx.fill();
}
