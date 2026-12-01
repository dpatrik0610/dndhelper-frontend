import type { Grid } from "@features/deepdelve/art/pixel";
import { FINE, toCanvas } from "@features/deepdelve/render/sprites";

interface CanvasText {
  text: string;
  x: number;
  y: number;
  color: string;
  alpha: number;
  size: number;
}

export class CanvasSurface {
  readonly ctx: CanvasRenderingContext2D;
  readonly dark = document.createElement("canvas");
  readonly dctx = this.dark.getContext("2d") as CanvasRenderingContext2D;
  private readonly words: CanvasText[] = [];
  private readonly overlayContext: CanvasRenderingContext2D | null;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly overlay?: HTMLCanvasElement,
  ) {
    this.ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    this.overlayContext = overlay?.getContext("2d") ?? null;
  }

  readonly draw = (grid: Grid, x: number, y: number, flip = false, alpha = 1) => {
    this.ctx.globalAlpha = alpha;
    this.drawSprite(grid, x, y, flip, 1);
    this.ctx.globalAlpha = 1;
  };

  readonly drawFine = (grid: Grid, x: number, y: number, flip = false) => {
    this.drawSprite(grid, x, y, flip, FINE);
  };

  private drawSprite(grid: Grid, x: number, y: number, flip: boolean, scale: number) {
    const { ctx } = this;
    const sprite = toCanvas(grid);
    const width = sprite.width / scale;
    const height = sprite.height / scale;
    const left = Math.round(x * scale) / scale;
    const top = Math.round(y * scale) / scale;
    if (!flip) {
      ctx.drawImage(sprite, left, top, width, height);
      return;
    }
    ctx.save();
    ctx.translate(left + width, top);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, 0, 0, width, height);
    ctx.restore();
  }

  readonly write = (text: string, x: number, y: number, color: string, alpha = 1, size = 8) => {
    this.words.push({ text, x, y, color, alpha, size });
  };

  flushText() {
    const { ctx, canvas, overlay, overlayContext, words } = this;
    const out = overlayContext ?? ctx;
    const scale = overlayContext && overlay ? (overlay.width * FINE) / canvas.width : 1;
    if (overlayContext && overlay) overlayContext.clearRect(0, 0, overlay.width, overlay.height);
    out.textAlign = "center";
    for (const word of words) {
      out.font = `600 ${word.size * scale}px "Pixelify Delve", "Pixelify Sans", monospace`;
      out.globalAlpha = word.alpha;
      out.fillStyle = "#000";
      out.fillText(word.text, (word.x + 1) * scale, (word.y + 1) * scale);
      out.fillStyle = word.color;
      out.fillText(word.text, word.x * scale, word.y * scale);
    }
    out.globalAlpha = 1;
    words.length = 0;
  }
}
