/** Animação em uma imagem vertical, com um quadro abaixo do outro. */
export class Sprite {
  readonly width: number;
  readonly height: number;

  constructor(
    private readonly image: HTMLImageElement,
    private readonly frames: number,
    private readonly frameDuration: number,
  ) {
    this.width = image.naturalWidth;
    this.height = image.naturalHeight / frames;
  }

  draw(ctx: CanvasRenderingContext2D, time: number, x: number, y: number): void {
    this.drawFrame(ctx, Math.floor(time / this.frameDuration) % this.frames, x, y);
  }

  drawFrame(ctx: CanvasRenderingContext2D, frame: number, x: number, y: number): void {
    const { image, width, height } = this;
    ctx.drawImage(image, 0, frame * height, width, height, x, y, width, height);
  }
}
