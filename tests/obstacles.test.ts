import { describe, expect, it } from 'vitest';
import { DIFFICULTY, OBSTACLES, PLAYER, STEP, WORLD } from '../src/config';
import { minGap, speedAt } from '../src/core/difficulty';
import { ObstacleField } from '../src/core/obstacles';

describe('dificuldade', () => {
  it('começa na velocidade inicial, cresce e respeita o limite', () => {
    expect(speedAt(0)).toBe(DIFFICULTY.initialSpeed);
    expect(speedAt(10)).toBeGreaterThan(speedAt(5));
    expect(speedAt(10_000)).toBe(DIFFICULTY.maxSpeed);
  });

  it('sempre deixa tempo de pousar entre dois obstáculos', () => {
    for (let elapsed = 0; elapsed <= 120; elapsed++) {
      const speed = speedAt(elapsed);
      expect(minGap(speed) / speed).toBeGreaterThan(PLAYER.jumpDuration);
    }
  });
});

describe('ObstacleField', () => {
  it('cria o primeiro obstáculo fora da tela, à direita', () => {
    const field = new ObstacleField(() => 0);
    field.update(STEP, 600);
    expect(field.items).toHaveLength(1);
    expect(field.items[0]?.x).toBeGreaterThanOrEqual(WORLD.width);
  });

  it('move os obstáculos para a esquerda', () => {
    const field = new ObstacleField(() => 0);
    field.update(STEP, 600);
    const before = field.items[0]?.x ?? NaN;
    field.update(0.1, 600);
    expect(field.items[0]?.x).toBeCloseTo(before - 60);
  });

  it('sorteia entre cano e espinhos', () => {
    const pipe = new ObstacleField(() => 0);
    const spikes = new ObstacleField(() => 0.99);
    pipe.update(STEP, 600);
    spikes.update(STEP, 600);
    expect(pipe.items[0]?.kind).toBe('pipe');
    expect(spikes.items[0]?.kind).toBe('spikes');
  });

  it('respeita a distância mínima e descarta o que saiu da tela', () => {
    const field = new ObstacleField(() => 0);
    let sawTwo = false;
    for (let i = 0; i < 60 * 20; i++) {
      field.update(STEP, 600);
      const [first, second] = field.items;
      if (first && second) {
        sawTwo = true;
        const gap = second.x - (first.x + OBSTACLES[first.kind].width);
        expect(gap).toBeGreaterThanOrEqual(minGap(600) - 1e-6);
      }
      for (const { kind, x } of field.items) expect(x + OBSTACLES[kind].width).toBeGreaterThan(0);
    }
    expect(sawTwo).toBe(true);
  });
});
