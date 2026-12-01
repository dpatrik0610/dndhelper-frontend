import { mix } from "@features/deepdelve/art/pixel";
import { compact } from "@features/deepdelve/domain/progression";
import { playerPos } from "@features/deepdelve/engine/coordinates";
import type { Game } from "@features/deepdelve/engine/model";
import { rand, T } from "@features/deepdelve/engine/tiles";
import { impactDuration, type ImpactStyle } from "@features/deepdelve/domain/impacts";

export const say = (g: Game, x: number, y: number, text: string, color: string, life = 1100) => {
  while (g.texts.some((t) => Math.abs(t.x - x) < 28 && Math.abs(t.y - y) < 9)) y -= 9;
  g.texts.push({ x, y, text, color, life });
};

export const tell = (g: Game, text: string, color = "#ffb347") => g.notes.push({ text, color });

export function showLoot(g: Game, i: number, ores: { index: number; n: number }[]) {
  const cx = ((i % g.W) + 0.5) * T;
  const cy = (Math.floor(i / g.W) + 0.5) * T;
  if (!ores.length) {
    tell(g, "Satchel full! The loot is lost.", "#ff8a6a");
    return;
  }
  const sorted = [...ores].sort((a, b) => a.index - b.index);
  for (const [k, o] of sorted.entries())
    say(g, cx, cy - k * 10, `+${compact(o.n)} ${g.oreNames[o.index]}`, g.oreColors[o.index], 2600 + k * 120);
}

export const sayOnce = (g: Game, key: string, text: string, color = "#ffb347") => {
  if (g.warned.has(key)) return;
  g.warned.add(key);
  tell(g, text, color);
};

export const shake = (g: Game, mag: number, ms: number) => {
  if (g.now >= g.shakeUntil || mag >= g.shakeMag) g.shakeMag = mag;
  g.shakeUntil = Math.max(g.shakeUntil, g.now + ms);
};

export const dust = (g: Game, x: number, y: number, n: number) => {
  for (let i = 0; i < n; i++)
    g.parts.push({
      x: x * T + (Math.random() - 0.5) * 8,
      y: y * T - 1,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -Math.random() * 0.9,
      life: 200 + Math.random() * 160,
      color: Math.random() < 0.5 ? "#8a7f70" : "#b8ad9c",
    });
};

export const burst = (g: Game, x: number, y: number, color: string, n: number, spread = 1.6) => {
  for (let i = 0; i < n; i++)
    g.parts.push({
      x,
      y,
      vx: (rand() - 0.5) * spread * 2,
      vy: -rand() * spread * 1.6,
      life: 300 + rand() * 250,
      color,
    });
};

export function scatterOre(g: Game, x: number, y: number, color: string) {
  const highlight = mix(color, "#ffffff", 0.32);
  const rotation = rand() * Math.PI * 2;
  for (let i = 0; i < 8; i++) {
    const angle = rotation + (i * Math.PI) / 4;
    const speed = 0.8 + rand() * 0.9;
    const duration = 360 + rand() * 140;
    g.parts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.45,
      life: duration,
      color: i % 3 === 0 ? highlight : color,
      pickup: { x, y, duration },
    });
  }
}

export function impact(g: Game, x: number, y: number, style: ImpactStyle, radius: number, color?: string) {
  if (g.impacts.length >= 48) g.impacts.shift();
  g.impacts.push({ x, y, at: g.now, style, radius, color });
}

export function stepEffects(g: Game, dt: number) {
  const f = dt / 16.67;
  const pos = playerPos(g);
  const pickupX = (pos.x + 0.5) * T;
  const pickupY = pos.y * T;
  if (g.impacts.length) g.impacts = g.impacts.filter((fx) => g.now - fx.at < impactDuration(fx.style));
  for (const q of g.parts) q.life -= dt;
  g.parts = g.parts.filter((q) => q.life > 0);
  for (const q of g.parts) {
    if (q.pickup) {
      const t = 1 - q.life / q.pickup.duration;
      const pull = t ** 3 * (4 - 3 * t);
      const scatter = 8 * (1 - (1 - t) ** 6) * (1 - pull);
      q.x = q.pickup.x + q.vx * scatter + (pickupX - q.pickup.x) * pull;
      q.y = q.pickup.y + q.vy * scatter + (pickupY - q.pickup.y) * pull;
      continue;
    }
    q.x += q.vx * f;
    q.y += q.vy * f;
    q.vy += 0.35 * f;
  }
  for (const t of g.texts) {
    t.life -= dt;
    t.y -= 0.5 * f;
  }
  g.texts = g.texts.filter((t) => t.life > 0);
  for (const z of g.zs) z.life -= dt;
  g.zs = g.zs.filter((z) => z.life > 0);
  for (const z of g.zs) {
    z.y -= 0.4 * f;
    z.x += Math.sin(z.life / 250) * 0.25 * f;
  }
}
