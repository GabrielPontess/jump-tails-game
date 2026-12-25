import { describe, expect, it } from 'vitest';
import { hitboxAt, overlaps } from '../src/core/collision';

const box = { x: 0, y: 0, width: 10, height: 10 };

describe('overlaps', () => {
  it('detecta sobreposição nos dois eixos', () => {
    expect(overlaps(box, { ...box, x: 9, y: 9 })).toBe(true);
  });

  it.each([
    ['à direita', { ...box, x: 10 }],
    ['à esquerda', { ...box, x: -10 }],
    ['em cima', { ...box, y: 10 }],
    ['embaixo', { ...box, y: -10 }],
  ])('não conta encostar na borda %s', (_, other) => {
    expect(overlaps(box, other)).toBe(false);
  });

  it('exige sobreposição nos dois eixos ao mesmo tempo', () => {
    expect(overlaps(box, { ...box, x: 5, y: 50 })).toBe(false);
  });
});

it('hitboxAt desloca a área de colisão', () => {
  const hitbox = { offsetX: 2, offsetY: 3, width: 4, height: 5 };
  expect(hitboxAt(100, 50, hitbox)).toEqual({ x: 102, y: 53, width: 4, height: 5 });
});
