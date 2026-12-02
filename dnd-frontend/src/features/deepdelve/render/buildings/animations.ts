import { spark } from "@features/deepdelve/render/effects";

type Ctx = CanvasRenderingContext2D;

export function chimneySmoke(ctx: Ctx, x: number, y: number, now: number) {
  ctx.fillStyle = "#b1aabb";
  for (let k = 0; k < 4; k++) {
    const age = (now / 2700 + k / 4) % 1;
    const size = 2 + Math.floor(age * 5);
    ctx.globalAlpha = (1 - age) * 0.47;
    ctx.fillRect(Math.round(x + age * 10 + Math.sin(age * 7) * 2), Math.round(y - 3 - age * 23), size, size - 1);
  }
  ctx.globalAlpha = 1;
}

export function hearthFire(ctx: Ctx, x: number, y: number, now: number, starfire = false) {
  const frame = Math.floor(now / 95);
  ctx.fillStyle = starfire ? "#a3caff" : "#ff9c40";
  ctx.fillRect(x - 2, y - 2, 5, 2);
  ctx.fillStyle = starfire ? "#e9f4ff" : "#ffe392";
  ctx.fillRect(x - 2 + (frame % 4), y - 2 - (frame % 3), 2, 3 + (frame % 3));
  ctx.fillStyle = starfire ? "#c5e1ff" : "#ffad61";
  for (let k = 0; k < 3; k++) {
    const age = (now / 1050 + k / 3) % 1;
    ctx.globalAlpha = 1 - age;
    ctx.fillRect(Math.round(x + (k - 1) * (1 + age * 5)), Math.round(y - 3 - age * 11), 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function hammerStrike(ctx: Ctx, x: number, y: number, now: number) {
  const phase = (now % 1300) / 1300;
  const swing = phase < 0.25 ? Math.round((1 - phase * 4) * 6) : 0;
  ctx.fillStyle = "#9e7456";
  ctx.fillRect(x - 5, y - 7 + swing, 1, 6);
  ctx.fillStyle = "#8f9bab";
  ctx.fillRect(x - 7, y - 9 + swing, 5, 2);
  if (phase >= 0.24) return;
  const age = phase / 0.24;
  ctx.globalAlpha = 1 - age;
  ctx.fillStyle = "#ffc26d";
  for (let k = -2; k <= 2; k++)
    spark(ctx, Math.round(x + k * age * 8), Math.round(y - age * (15 - Math.abs(k) * 2) + age * age * 4), 1);
  ctx.globalAlpha = 1;
}

export function hangingSign(ctx: Ctx, x: number, y: number, now: number, emblem: string) {
  const sway = Math.round(Math.sin(now / 440) * 2);
  ctx.fillStyle = "#ab8a63";
  ctx.fillRect(x - 3, y, 7, 1);
  ctx.fillRect(x + sway, y + 1, 1, 3);
  ctx.fillStyle = "#442f30";
  ctx.fillRect(x - 3 + sway, y + 4, 7, 6);
  ctx.fillStyle = "#795c45";
  ctx.fillRect(x - 2 + sway, y + 5, 5, 4);
  ctx.fillStyle = emblem;
  ctx.fillRect(x - 1 + sway, y + 6, 3, 2);
}

export function chapelBell(ctx: Ctx, x: number, y: number, now: number) {
  const swing = Math.round(Math.sin(now / 365) * 3);
  ctx.fillStyle = "#986042";
  ctx.fillRect(x - 3, y, 7, 1);
  ctx.fillRect(x + swing, y + 1, 1, 3);
  ctx.fillStyle = "#c89653";
  ctx.fillRect(x - 2 + swing, y + 3, 5, 5);
  ctx.fillStyle = "#e7bb67";
  ctx.fillRect(x - 3 + swing, y + 7, 7, 1);
  ctx.fillRect(x + swing, y + 8, 1, 1);
}
