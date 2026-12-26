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

/** Quebra o texto entre palavras, em linhas de até `maxChars` letras. */
export function wrapText(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && longer.length > maxChars) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return [...lines, line];
}
