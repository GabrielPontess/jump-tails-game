export const FONT = '"Press Start 2P"';

/** Texto branco com contorno, legível sobre qualquer parte da cena. */
export function drawText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign,
): void {
  ctx.font = `${size}px ${FONT}, monospace`;
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, size / 4);
  ctx.strokeStyle = '#1d1a2e';
  ctx.fillStyle = '#fff';
  ctx.strokeText(value, x, y);
  ctx.fillText(value, x, y);
}

export function gemsLabel(count: number): string {
  return `${count} ${count === 1 ? 'gema' : 'gemas'}`;
}
