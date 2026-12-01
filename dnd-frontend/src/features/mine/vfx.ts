export type ImpactStyle = "strike" | "fire" | "blast" | "ward" | "heal" | "treasure" | "forge" | "wyrm" | "byeshkDash" | "crimson" | "stellar" | "singularity";

export const COSMIC_FIRE = { shadow: "#35318d", flame: "#568bff", core: "#d8f6ff", rgb: [97, 122, 255] } as const;

export interface Impact {
  x: number;
  y: number;
  at: number;
  style: ImpactStyle;
  radius: number;
  color?: string;
}

const PALETTE = {
  strike: ["#ffbc62", "#fff5d2", 300, 8],
  fire: ["#f55227", "#fff196", 460, 12],
  blast: ["#fe782e", "#fff3ba", 600, 24],
  ward: ["#70b7ff", "#e8feff", 480, 12],
  heal: ["#e687c4", "#ffe1ed", 720, 8],
  treasure: ["#f5bd52", "#fff6d6", 920, 12],
  forge: ["#b49aff", "#fff7db", 1100, 10],
  wyrm: ["#ff7140", "#ffe0a2", 1300, 24],
  byeshkDash: ["#a866ff", "#f6d5ff", 420, 6],
  crimson: ["#c20d36", "#ff91a2", 460, 18],
  stellar: ["#8067ea", COSMIC_FIRE.core, 520, 20],
  singularity: [COSMIC_FIRE.flame, COSMIC_FIRE.core, 850, 32],
} as const satisfies Record<ImpactStyle, readonly [string, string, number, number]>;

export const impactDuration = (style: ImpactStyle) => PALETTE[style][2];

const TURN = Math.PI * 2;
const phase = (now: number, offset: number, period: number) => ((now + offset) % period) / period;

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

export function drawImpact(
  ctx: CanvasRenderingContext2D,
  fx: Impact,
  x: number,
  y: number,
  now: number,
  calm: boolean,
) {
  const [base, light, duration, count] = PALETTE[fx.style];
  const t = (now - fx.at) / duration;
  if (t < 0 || t >= 1) return;
  if (fx.style === "byeshkDash") {
    if (!calm) drawByeshkRune(ctx, x, y, fx.radius, t);
    return;
  }
  if (fx.style === "singularity") {
    drawSingularity(ctx, x, y, fx.radius, t, calm);
    return;
  }
  const color = fx.color ?? base;
  const fade = 1 - t;
  const spread = calm ? 0.7 : 1 - fade ** 2;
  const radius = Math.max(2, fx.radius * (0.15 + 0.85 * spread));
  const rising = fx.style === "heal" || fx.style === "forge" || fx.style === "treasure";
  const floor = fx.style === "forge" || fx.style === "heal";
  const hot = fx.style === "fire" || fx.style === "blast" || fx.style === "wyrm" || fx.style === "crimson" || fx.style === "stellar";
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.globalAlpha = fade * 0.68;
  ctx.lineWidth = hot ? 2 : 1;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * (floor ? 0.28 : 0.84), 0, 0, TURN);
  ctx.stroke();
  if (rising || hot) {
    ctx.strokeStyle = light;
    ctx.lineWidth = 1;
    ctx.globalAlpha = fade * 0.48;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.68, radius * (floor ? 0.17 : 0.6), 0, 0, TURN);
    ctx.stroke();
  }
  if (fx.style === "treasure" || fx.style === "forge" || fx.style === "wyrm") {
    const top = y - radius * 1.25;
    const beam = ctx.createLinearGradient(x, y, x, top);
    beam.addColorStop(0, light);
    beam.addColorStop(0.32, color);
    beam.addColorStop(1, "transparent");
    ctx.globalAlpha = fade * 0.44;
    ctx.fillStyle = beam;
    ctx.fillRect(Math.round(x - radius * 0.12), top, Math.max(2, radius * 0.24), y - top);
  }
  const points = calm ? count / 2 : count;
  for (let k = 0; k < points; k++) {
    const angle = (TURN * k) / points + (rising ? spread * 0.52 : 0);
    const dist = radius * (0.78 + (k % 4) * 0.15);
    const sx = x + Math.cos(angle) * dist;
    const sy = y + Math.sin(angle) * dist * (rising ? 0.46 : 0.82) - (rising ? spread * (9 + (k % 3) * 7) : 0);
    ctx.globalAlpha = fade * (k % 3 === 0 ? 1 : 0.64);
    ctx.fillStyle = k % 3 === 0 ? light : color;
    if (k % 3 === 0) spark(ctx, sx, sy, rising ? 2 : 1);
    else ctx.fillRect(Math.round(sx), Math.round(sy), 1, hot ? 3 : 1);
  }
  ctx.restore();
}

function drawSingularity(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, t: number, calm: boolean) {
  const fade = (1 - t) ** 1.3;
  const spread = calm ? 0.8 : 1 - (1 - t) ** 4;
  const disk = radius * (0.32 + spread * 0.68);
  const core = disk * 0.29;
  ctx.save();
  glow(ctx, x, y, disk * 1.45, COSMIC_FIRE.rgb, fade * 0.64);
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let n = 0; n <= 24; n++) {
      const u = n / 24;
      const a = u * 3.8 + (arm * TURN) / 3 - (calm ? 0 : t * 5);
      const r = core + (disk - core) * u;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r * 0.57;
      if (n === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = arm === 1 ? "#9b55ff" : COSMIC_FIRE.flame;
    ctx.globalAlpha = fade * 0.46;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = COSMIC_FIRE.core;
    ctx.globalAlpha = fade * 0.75;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, core, 0, TURN);
  ctx.fillStyle = "#060311";
  ctx.globalAlpha = fade;
  ctx.fill();
  ctx.strokeStyle = "#b0a9ff";
  ctx.stroke();
  const stars = calm ? 10 : PALETTE.singularity[3];
  for (let k = 0; k < stars; k++) {
    const a = k * 2.4 - (calm ? 0 : t * (2 + (k % 3)));
    const r = disk * (0.5 + (k % 9) * 0.09);
    ctx.globalAlpha = fade * (0.65 + (k % 3) * 0.16);
    ctx.fillStyle = k % 3 ? COSMIC_FIRE.flame : COSMIC_FIRE.core;
    spark(ctx, Math.cos(a) * r, Math.sin(a) * r * 0.74, k % 3 ? 1 : 2);
  }
  ctx.restore();
}

export function drawCleave(ctx: CanvasRenderingContext2D, angle: number, color: string, tier: number) {
  const radius = tier >= 9 ? 21 : 18;
  ctx.save();
  ctx.lineCap = "round";
  for (const [r, width, opacity] of [[radius, 6, 0.28], [radius + 1, 2, 0.84], [radius - 4, 1, 0.6]]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, angle - 1.15, angle + 0.12);
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = width === 1 ? "#fff0f8" : color;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBurn(
  ctx: CanvasRenderingContext2D,
  x: number,
  feet: number,
  width: number,
  height: number,
  now: number,
  calm: boolean,
) {
  const span = Math.min(width * 0.5, 24);
  const scale = Math.max(0.45, Math.min(1.7, height / 20));
  ctx.save();
  glow(ctx, x, feet - height * 0.38, Math.max(9, span + 7), [245, 62, 16], 0.34);
  // Keep the flames along the silhouette and leave its center easy to read.
  for (let k = 0; k < 6; k++) {
    const side = k % 2 === 0 ? -1 : 1;
    const t = phase(now, k * 231, 670 + k * 61);
    const sx = x + side * span * (0.93 - (k % 3) * 0.2) + Math.sin(t * TURN + k) * 2;
    const sy = feet - 1 - t * height * 0.78;
    const h = Math.max(3, Math.round((5 + (1 - t) * 7) * scale));
    ctx.globalAlpha = 0.84 * (1 - t * 0.57);
    ctx.fillStyle = "#a52c15";
    ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - h + 2, 5, h - 1);
    ctx.fillStyle = "#ff6c23";
    ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - h, 3, h);
    ctx.fillStyle = "#ffe495";
    ctx.fillRect(Math.round(sx), Math.round(sy) - Math.ceil(h * 0.53), 1, Math.ceil(h * 0.53));
    if (calm) continue;
    ctx.globalAlpha = (1 - t) * 0.66;
    ctx.fillStyle = "#423039";
    ctx.fillRect(
      Math.round(sx + side * t * 6) - 1,
      Math.round(feet - height * (0.48 + t * 0.92)),
      3 + Math.round(t * 4),
      3,
    );
    ctx.fillStyle = "#ffa740";
    ctx.fillRect(Math.round(sx - side * t * 4), Math.round(sy - 8 - t * 5), 1, 2);
  }
  ctx.restore();
}

const STATUS_COLORS = {
  shield: "#c3edff",
  regen: "#ff9fc6",
  glow: "#ffe795",
  christmas: "#bce5b2",
  poison: "#a3ef56",
  slow: "#9fe6ff",
  root: "#b3ed84",
  dim: "#9882b8",
};

export function drawStatus(
  ctx: CanvasRenderingContext2D,
  status: keyof typeof STATUS_COLORS,
  x: number,
  feet: number,
  now: number,
) {
  ctx.save();
  if (status === "shield" || status === "root") {
    ctx.strokeStyle = status === "shield" ? "#9ad8ff" : "#9be07a";
    ctx.globalAlpha = status === "shield" ? 0.62 : 0.46;
    ctx.beginPath();
    ctx.ellipse(x, feet - 9, 12, status === "shield" ? 14 : 10, 0, 0, TURN);
    ctx.stroke();
  }
  ctx.fillStyle = STATUS_COLORS[status];
  for (let k = 0; k < 4; k++) {
    const t = phase(now, k * 337, 1400);
    const angle = t * TURN;
    const sx = x + Math.cos(angle) * (status === "glow" || status === "dim" ? 7 : 12);
    const sy =
      status === "slow" || status === "root"
        ? feet - 2 + Math.sin(angle) * 3
        : feet - 28 * t - (status === "dim" ? 18 : 0);
    ctx.globalAlpha = 0.27 + 0.63 * Math.sin(t * Math.PI);
    if (status === "poison" || status === "dim") ctx.fillRect(Math.round(sx), Math.round(sy), (k % 2) + 1, (k % 2) + 1);
    else spark(ctx, sx, sy, status === "glow" || status === "regen" ? 2 : 1);
  }
  ctx.restore();
}

function drawByeshkRune(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, t: number) {
  const [violet, light, , count] = PALETTE.byeshkDash;
  const r = radius * (0.55 + 0.65 * (1 - (1 - t) ** 2));
  ctx.save();
  ctx.globalAlpha = (1 - t) ** 1.5;
  glow(ctx, x, y, r + 4, [132, 52, 255], 0.42);
  ctx.strokeStyle = violet;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.42, 0, 0, TURN);
  ctx.moveTo(x + r * 0.7, y);
  ctx.ellipse(x, y, r * 0.7, r * 0.29, 0, 0, TURN);
  ctx.stroke();
  ctx.strokeStyle = light;
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * TURN + t * 1.4;
    const gx = Math.round(x + Math.cos(angle) * r);
    const gy = Math.round(y + Math.sin(angle) * r * 0.42);
    ctx.beginPath();
    ctx.moveTo(gx, gy - 2);
    ctx.lineTo(gx + 1.5, gy);
    ctx.lineTo(gx, gy + 2);
    ctx.lineTo(gx - 1.5, gy);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawByeshkDash(ctx: CanvasRenderingContext2D, from: number, to: number, y: number, progress: number) {
  const span = to - from;
  if (Math.abs(span) < 1) return;
  const [violet, light] = PALETTE.byeshkDash;
  const fade = 1 - progress * 0.5;
  const ribbon = ctx.createLinearGradient(from, y, to, y);
  ribbon.addColorStop(0, "#7938d8");
  ribbon.addColorStop(0.55, violet);
  ribbon.addColorStop(1, light);

  ctx.save();
  ctx.lineCap = "round";
  glow(ctx, to, y, 15, [161, 67, 255], 0.55 * fade);
  for (const side of [-1, 1]) {
    const curl = side * (8 + 5 * progress);
    ctx.beginPath();
    ctx.moveTo(from, y);
    ctx.bezierCurveTo(from + span * 0.3, y + curl, to - span * 0.25, y - curl * 1.7, to, y);
    ctx.strokeStyle = "#8e37f5";
    ctx.lineWidth = 6;
    ctx.globalAlpha = fade * 0.42;
    ctx.stroke();
    ctx.strokeStyle = ribbon;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = fade;
    ctx.stroke();
  }

  ctx.globalAlpha = fade * 0.9;
  const step = Math.sign(span) * 4;
  const sparks = Math.min(12, Math.floor(Math.abs(span) / 4));
  for (let k = 1; k <= sparks; k++) {
    const x = to - k * step;
    const offset = (k % 2 ? -1 : 1) * (4 + ((k * 7) % 8) * progress);
    ctx.fillStyle = k % 3 === 0 ? light : violet;
    spark(ctx, x, y + offset, k % 3 === 0 ? 2 : 1);
  }
  ctx.restore();
}

export function drawDash(
  ctx: CanvasRenderingContext2D,
  from: number,
  to: number,
  y: number,
  color: string,
  tier: number,
  fade: number,
) {
  const dir = Math.sign(to - from);
  const length = Math.abs(to - from);
  if (length < 1) return;
  ctx.save();
  const ribbon = ctx.createLinearGradient(from, y, to, y);
  ribbon.addColorStop(0, "transparent");
  ribbon.addColorStop(0.72, color);
  ribbon.addColorStop(1, tier === 9 ? "#ff9aaa" : tier === 10 ? COSMIC_FIRE.core : "#fff6dc");
  if (tier >= 9) {
    ctx.globalAlpha = fade * 0.25;
    ctx.fillStyle = ribbon;
    ctx.fillRect(Math.min(from, to), y - 6, length, 12);
    glow(ctx, to, y, 18, tier === 9 ? [220, 14, 58] : COSMIC_FIRE.rgb, 0.48 * fade);
  }
  for (let k = 0; k < (tier >= 8 ? 3 : 2); k++) {
    const offset = (k - 1) * 4;
    ctx.globalAlpha = fade * (k === 1 ? 0.82 : 0.42);
    ctx.fillStyle = ribbon;
    ctx.fillRect(Math.min(from, to), Math.round(y + offset), length, k === 1 ? 2 : 1);
  }
  if (tier >= 6) {
    for (let k = 1; k <= Math.min(12, Math.floor(length / 5)); k++) {
      ctx.globalAlpha = fade * (0.42 + (k % 3) * 0.19);
      ctx.fillStyle = k % 3 ? color : tier === 9 ? "#ff9aaa" : tier === 10 ? COSMIC_FIRE.core : "#ffefc0";
      spark(ctx, to - dir * k * 5, y + ((k * 11) % 15) - 7, tier >= 9 && k % 3 === 0 ? 2 : 1);
    }
  }
  ctx.restore();
}

export function drawConstellation(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, large: boolean) {
  const radius = large ? 17 : 12;
  ctx.save();
  ctx.strokeStyle = "#aebeff";
  ctx.globalAlpha = large ? 0.7 : 0.48;
  ctx.beginPath();
  for (let k = 0; k <= 5; k++) {
    const angle = now / 1950 + (k * TURN * 2) / 5;
    const sx = Math.round(x + Math.cos(angle) * radius);
    const sy = Math.round(y + Math.sin(angle) * radius * 0.5);
    if (k === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  for (let k = 0; k < 5; k++) {
    const angle = now / 1950 + (k * TURN) / 5;
    ctx.fillStyle = k % 2 ? "#b5cdff" : "#fff6d3";
    ctx.globalAlpha = 0.58 + Math.sin(now / 310 + k) * 0.22;
    spark(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.5, k === 0 && large ? 2 : 1);
  }
  ctx.restore();
}

export function drawFireTail(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  length: number,
  now: number,
  cosmic = false,
) {
  const speed = Math.hypot(vx, vy) || 1;
  const dx = vx / speed;
  const dy = vy / speed;
  ctx.save();
  for (let k = 8; k > 0; k--) {
    const t = k / 8;
    const drift = Math.sin(now / 110 + k * 1.8) * t * 3;
    const sx = Math.round(x - dx * length * t + dy * drift);
    const sy = Math.round(y - dy * length * t - dx * drift);
    const size = Math.max(1, Math.round((length / 4) * (1 - t)));
    ctx.fillStyle = cosmic
      ? t > 0.65 ? COSMIC_FIRE.shadow : t > 0.3 ? COSMIC_FIRE.flame : COSMIC_FIRE.core
      : t > 0.65 ? "#723027" : t > 0.3 ? "#db4620" : "#ffb853";
    ctx.globalAlpha = 1 - t * 0.76;
    ctx.fillRect(sx - (size >> 1), sy - (size >> 1), size, size);
    if (cosmic && k % 3 === 0) spark(ctx, sx + dy * 5, sy - dx * 5, 1);
  }
  ctx.restore();
}
