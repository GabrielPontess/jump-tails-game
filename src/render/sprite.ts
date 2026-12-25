/** Animação em uma imagem vertical, com um quadro abaixo do outro. */
export class Sprite {
  private readonly frameHeight: number;

  constructor(
    private readonly image: HTMLImageElement,
    private readonly frames: number,
    private readonly frameDuration: number,
  ) {
    this.frameHeight = image.naturalHeight / frames;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    time: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void {
    const frame = Math.floor(time / this.frameDuration) % this.frames;
    const sourceY = frame * this.frameHeight;
    const sourceWidth = this.image.naturalWidth;
    ctx.drawImage(this.image, 0, sourceY, sourceWidth, this.frameHeight, x, y, width, height);
  }
}
