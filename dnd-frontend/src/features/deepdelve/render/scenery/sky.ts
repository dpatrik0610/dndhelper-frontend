import nightCloudUrl from "@features/deepdelve/assets/environment/saltbell/night-cloud.webp";
import nightSkyUrl from "@features/deepdelve/assets/environment/saltbell/night-sky.webp";
import { type Ctx, hash } from "@features/deepdelve/render/scenery/layout";
import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";

const SKY_BLEED = 48;
const getSky = rasterTexture(nightSkyUrl);
const getCloud = rasterTexture(nightCloudUrl);
const CLOUDS = Array.from({ length: 6 }, (_, index) => ({
  width: 36 + Math.floor(hash(index, 50) * 50),
  heightRatio: 0.1 + hash(index, 51) * 0.42,
  origin: hash(index, 52),
  speed: 0.6 + hash(index, 53) * 0.8,
  parallax: 0.06 + hash(index, 54) * 0.12,
}));

export const moonAt = (width: number, ox: number) => ({ x: Math.round(width * 0.76 + ox * 0.04), y: 24 });

function drawMoon(ctx: Ctx, x: number, y: number) {
  const radius = 8;
  ctx.fillStyle = "#efe8cf";
  for (let dy = -radius; dy <= radius; dy++) {
    const halfWidth = Math.round(Math.sqrt(radius ** 2 - dy ** 2));
    ctx.fillRect(x - halfWidth, y + dy, 2 * halfWidth + 1, 1);
  }
  ctx.fillStyle = "#cfc6a8";
  for (const [dx, dy, width] of [
    [-3, -2, 2],
    [2, 1, 3],
    [-1, 4, 2],
    [3, -4, 1],
  ]) {
    ctx.fillRect(x + dx, y + dy, width, width > 1 ? 2 : 1);
  }
}

function drawClouds(ctx: Ctx, image: HTMLImageElement, now: number, ox: number, gy: number, width: number) {
  const span = width + 220;
  const aspect = image.naturalHeight / image.naturalWidth;
  ctx.save();
  ctx.globalAlpha = 0.82;
  for (const cloud of CLOUDS) {
    const raw = cloud.origin * span + (now / 1000) * cloud.speed + ox * cloud.parallax;
    const x = Math.round(((raw % span) + span) % span) - 110;
    ctx.drawImage(image, x, Math.round(gy * cloud.heightRatio), cloud.width, Math.round(cloud.width * aspect));
  }
  ctx.restore();
}

export function islandSky(ctx: Ctx, now: number, ox: number, gy: number, width: number) {
  const sky = getSky();
  const cloud = getCloud();
  if (sky) {
    const drift = Math.max(-SKY_BLEED, Math.min(SKY_BLEED, Math.round(ox * 0.02)));
    ctx.drawImage(sky, drift - SKY_BLEED, 0, width + 2 * SKY_BLEED, gy);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, 0, gy);
    gradient.addColorStop(0, "#04031a");
    gradient.addColorStop(1, "#3a2a58");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, gy);
  }

  const moon = moonAt(width, ox);
  drawMoon(ctx, moon.x, moon.y);
  if (cloud) drawClouds(ctx, cloud, now, ox, gy, width);
}
