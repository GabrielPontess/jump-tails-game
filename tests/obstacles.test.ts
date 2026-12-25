import { describe, expect, it } from 'vitest';
import { DIFFICULTY, OBSTACLES, PLAYER, STEP, WORLD } from '../src/config';
import { minGap, speedAt } from '../src/core/difficulty';
import { ObstacleField } from '../src/core/obstacles';

describe('dificuldade', () => {
  it('começa na velocidade inicial e nunca passa do limite', () => {
    expect(speedAt(0)).toBe(DIFFICULTY.initialSpeed);
    expect(speedAt(10_000)).toBeLessThanOrEqual(DIFFICULTY.maxSpeed);
  });

  it('cresce a cada segundo nos primeiros 3 minutos', () => {
    for (let second = 1; second <= 180; second++) {
      expect(speedAt(second)).toBeGreaterThan(speedAt(second - 1));
    }
  });

  it('já dá para notar a diferença em 10 segundos', () => {
    expect(speedAt(10) / speedAt(0)).toBeGreaterThan(1.25);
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

  it.each([
    [0, 'crate'],
    [0.5, 'spikes'],
    [0.99, 'opossum'],
  ])('o sorteio %f cria o obstáculo %s', (value, kind) => {
    const field = new ObstacleField(() => value);
    field.update(STEP, 600);
    expect(field.items[0]?.kind).toBe(kind);
  });

  it('o gambá corre em direção ao jogador, mais rápido que o chão', () => {
    const field = new ObstacleField(() => 0.99);
    field.update(STEP, 600);
    const before = field.items[0]?.x ?? NaN;
    field.update(0.1, 600);
    expect(before - (field.items[0]?.x ?? NaN)).toBeGreaterThan(60 + 10);
  });

  it.each([DIFFICULTY.initialSpeed, 800, DIFFICULTY.maxSpeed])(
    'a %i px/s, há tempo para pular mesmo com um gambá atrás de outro obstáculo',
    (speed) => {
      // Alterna os sorteios de tipo e de folga: caixa e gambá, sempre com a folga mínima.
      const kinds = [0, 0.99];
      let calls = 0;
      const field = new ObstacleField(() =>
        calls++ % 2 === 0 ? (kinds[(calls >> 1) % 2] ?? 0) : 0,
      );
      const seen = new Set<string>();
      let time = 0;
      let lastCleared: number | undefined;
      let previous = field.items;

      for (let i = 0; i < 60 * 30; i++) {
        field.update(STEP, speed);
        time += STEP;
        const passed = (items: typeof field.items, edge: 'left' | 'right') =>
          items.filter(({ kind, x }) => {
            const position = edge === 'left' ? x : x + OBSTACLES[kind].width;
            return position <= PLAYER.x;
          }).length;

        if (passed(field.items, 'left') > passed(previous, 'left') && lastCleared !== undefined) {
          expect(time - lastCleared).toBeGreaterThanOrEqual(minGap(speed) / speed - 2 * STEP);
        }
        if (passed(field.items, 'right') > passed(previous, 'right')) lastCleared = time;
        for (const { kind } of field.items) seen.add(kind);
        previous = field.items;
      }
      expect([...seen].sort()).toEqual(['crate', 'opossum']);
    },
  );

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
