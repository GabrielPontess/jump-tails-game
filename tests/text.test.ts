import { describe, expect, it } from 'vitest';
import { wrapText } from '../src/render/text';

describe('wrapText', () => {
  it('não mexe no que cabe', () => {
    expect(wrapText('Fim de jogo', 11)).toEqual(['Fim de jogo']);
  });

  it('quebra entre palavras, sem perder nenhuma', () => {
    const text = 'Toque de novo no ar para o pulo duplo';
    const lines = wrapText(text, 20);
    expect(lines).toHaveLength(2);
    expect(lines.join(' ')).toBe(text);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(20);
  });
});
