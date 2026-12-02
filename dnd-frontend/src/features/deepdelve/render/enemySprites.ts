import { rasterTexture } from "@features/deepdelve/render/scenery/rasterTexture";

export const MIMIC_ART = "chest-mimic";

const REGULAR = [
  "", "giant-rat", "kobold-digger", "cave-spider", "skeleton-miner", "magma-mephit", "duergar-raider",
  "salamander", "gelatinous-cube", "xorn", "star-golem", MIMIC_ART, "ashen-wyrm", "fire-elemental",
] as const;

const RARE: Partial<Record<number, string>> = {
  3: "venom-spider",
  4: "zombie-miner",
  6: "undead-duergar",
  7: "magma-worm-head",
};

const sheets = import.meta.glob<string>("../assets/enemies/*.webp", { eager: true, import: "default", query: "?url" });
const textures = new Map<string, ReturnType<typeof rasterTexture>>();
const tints = new Map<string, HTMLCanvasElement>();
const FRAME_COUNT = 4;

export const enemyArt = (kind: number, rare: boolean) => (rare ? RARE[kind] : undefined) ?? REGULAR[kind];

export function drawEnemyFrame(
  ctx: CanvasRenderingContext2D,
  key: string,
  frame: number,
  x: number,
  y: number,
  width: number,
  height: number,
  flip = false,
  alpha = 1,
  tint?: string,
) {
  const url = sheets[`../assets/enemies/${key}.webp`];
  if (!url) return false;
  let texture = textures.get(key);
  if (!texture) {
    texture = rasterTexture(url);
    textures.set(key, texture);
  }
  const image = texture();
  if (!image || image.naturalWidth % FRAME_COUNT !== 0) return false;

  const sw = image.naturalWidth / FRAME_COUNT;
  const sh = image.naturalHeight;
  let source: CanvasImageSource = image;
  let sx = frame * sw;
  if (tint) {
    const tintKey = `${key}:${frame}:${tint}`;
    let tinted = tints.get(tintKey);
    if (!tinted) {
      tinted = document.createElement("canvas");
      tinted.width = sw;
      tinted.height = sh;
      const tintContext = tinted.getContext("2d");
      if (!tintContext) return false;
      tintContext.drawImage(image, sx, 0, sw, sh, 0, 0, sw, sh);
      tintContext.globalCompositeOperation = "source-in";
      tintContext.fillStyle = tint;
      tintContext.fillRect(0, 0, sw, sh);
      tints.set(tintKey, tinted);
    }
    source = tinted;
    sx = 0;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x) + (flip ? width : 0), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(source, sx, 0, sw, sh, 0, 0, width, height);
  ctx.restore();
  return true;
}
