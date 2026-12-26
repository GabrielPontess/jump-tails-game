import { describe, expect, it } from 'vitest';
import { DIFFICULTY, OBSTACLES, PLAYER, STEP, WORLD } from '../src/config';
import { minGap, speedAt } from '../src/core/difficulty';
import { overlaps } from '../src/core/collision';
import { ObstacleField, obstacleHitbox, type ObstacleKind } from '../src/core/obstacles';
import { Player } from '../src/core/player';
import { seeded } from './helpers';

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

const SPEEDS = [DIFFICULTY.initialSpeed, 800, DIFFICULTY.maxSpeed];

/** Tempo entre o fim de um obstáculo e o começo do próximo passarem pelo jogador. */
function measureArrivals(field: ObstacleField, speed: number, seconds: number) {
  const arrivals: { kind: ObstacleKind; wait: number }[] = [];
  let lastCleared: number | undefined;

  for (let time = 0; time < seconds; time += STEP) {
    const before = field.items;
    field.update(STEP, speed);
    for (const { kind, x } of before) {
      const { width, ownSpeed } = OBSTACLES[kind];
      const after = x - (speed + ownSpeed) * STEP;
      if (x > PLAYER.x && after <= PLAYER.x && lastCleared !== undefined) {
        arrivals.push({ kind, wait: time - lastCleared });
      }
      if (x + width > PLAYER.x && after + width <= PLAYER.x) lastCleared = time;
    }
  }
  return arrivals;
}

/** Encontra um obstáculo apertando nos momentos dados, em segundos. */
function face(kind: ObstacleKind, speed: number, presses: number[]): 'hit' | 'over' | 'under' {
  const player = new Player();
  const pending = [...presses];
  const { ownSpeed, width } = OBSTACLES[kind];
  let result: 'over' | 'under' = 'under';
  let x: number = WORLD.width;
  for (let time = 0; x > -width; time += STEP) {
    if (pending[0] !== undefined && time >= pending[0]) {
      player.jump();
      pending.shift();
    }
    player.update(STEP);
    x -= (speed + ownSpeed) * STEP;
    const area = obstacleHitbox({ kind, x });
    if (overlaps(player.hitbox, area)) return 'hit';
    // Na mesma coluna do obstáculo, com os pés acima dele.
    const sameColumn = overlaps({ ...player.hitbox, y: 0 }, { ...area, y: 0 });
    if (sameColumn && player.altitude >= area.y + area.height) result = 'over';
  }
  return result;
}

const MOMENTS = Array.from({ length: 120 }, (_, i) => i * STEP);
const doubleJumps = (kind: ObstacleKind, speed: number) =>
  MOMENTS.map((first) => face(kind, speed, [first, first + 0.3]));

describe('pilha de 3', () => {
  it.each(SPEEDS)(
    'a %i px/s, não passa com nenhum pulo simples, mas passa com o duplo',
    (speed) => {
      expect(MOMENTS.filter((first) => face('stack3', speed, [first]) !== 'hit')).toEqual([]);
      expect(doubleJumps('stack3', speed)).toContain('over');
    },
  );
});

describe('águia', () => {
  it.each(SPEEDS)('a %i px/s, passa por cima de quem fica no chão', (speed) => {
    expect(face('eagle', speed, [])).toBe('under');
  });

  it.each(SPEEDS)('a %i px/s, acerta o pulo simples, e só o duplo passa por cima', (speed) => {
    const simple = MOMENTS.map((first) => face('eagle', speed, [first]));
    expect(simple).not.toContain('over');
    // Pular é perigoso por pelo menos meio segundo.
    expect(simple.filter((result) => result === 'hit').length * STEP).toBeGreaterThan(0.5);
    expect(doubleJumps('eagle', speed)).toContain('over');
  });
});

/** Roda até o primeiro obstáculo entrar. */
function untilFirst(field: ObstacleField): void {
  while (field.items.length === 0) field.update(STEP, 600);
}

describe('ObstacleField', () => {
  it.each([
    [0, 'crate', DIFFICULTY.firstArrival],
    [0.5, 'spikes', DIFFICULTY.firstArrival],
    [0.99, 'opossum', 2],
  ])('com o sorteio %f (%s), o primeiro obstáculo dá tempo de se preparar', (value, _, least) => {
    const field = new ObstacleField(() => value);
    let time = 0;
    for (; (field.items[0]?.x ?? Infinity) > PLAYER.x; time += STEP) {
      field.update(STEP, DIFFICULTY.initialSpeed);
    }
    expect(time).toBeGreaterThanOrEqual(least - 2 * STEP);
    expect(time).toBeLessThanOrEqual(DIFFICULTY.firstArrival + 2 * STEP);
  });

  it('nada nasce à vista, nem na tela mais larga', () => {
    const field = new ObstacleField(seeded(1));
    const seen = new Set<unknown>();
    for (let time = 0; time < 60; time += STEP) {
      const spawned = field.update(STEP, speedAt(time));
      if (!spawned) continue;
      seen.add(spawned.kind);
      expect(spawned.x).toBeGreaterThanOrEqual(WORLD.maxWidth);
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it('cria o primeiro obstáculo fora da tela, à direita', () => {
    const field = new ObstacleField(() => 0);
    untilFirst(field);
    expect(field.items).toHaveLength(1);
    expect(field.items[0]?.x).toBeGreaterThanOrEqual(WORLD.maxWidth);
  });

  it('move os obstáculos para a esquerda', () => {
    const field = new ObstacleField(() => 0);
    untilFirst(field);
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
    untilFirst(field);
    expect(field.items[0]?.kind).toBe(kind);
  });

  it('o gambá corre em direção ao jogador, mais rápido que o chão', () => {
    const field = new ObstacleField(() => 0.99);
    untilFirst(field);
    const before = field.items[0]?.x ?? NaN;
    field.update(0.1, 600);
    expect(before - (field.items[0]?.x ?? NaN)).toBeGreaterThan(60 + 10);
  });

  it.each(SPEEDS)('a %i px/s, há tempo para pular qualquer sequência', (speed) => {
    // Passa por todos os tipos, sempre com a folga mínima.
    const kinds = [0, 0.2, 0.4, 0.55, 0.7, 0.99];
    let calls = 0;
    const field = new ObstacleField(() =>
      calls++ % 2 === 0 ? (kinds[(calls >> 1) % kinds.length] ?? 0) : 0,
    );
    const arrivals = measureArrivals(field, speed, 90);
    for (const { kind, wait } of arrivals) {
      const needed = minGap(speed) / speed + OBSTACLES[kind].leadTime;
      expect(wait).toBeGreaterThanOrEqual(needed - 2 * STEP);
    }
    expect(new Set(arrivals.map(({ kind }) => kind)).size).toBe(Object.keys(OBSTACLES).length);
  });

  it.each([1, 2, 3])('as pilhas e a águia só entram depois da hora (semente %i)', (seed) => {
    const field = new ObstacleField(seeded(seed));
    const firstSeen = new Map<string, number>();
    for (let time = 0; time < 90; time += STEP) {
      field.update(STEP, 600);
      for (const { kind } of field.items) if (!firstSeen.has(kind)) firstSeen.set(kind, time);
    }
    expect(firstSeen.get('stack2')).toBeGreaterThanOrEqual(OBSTACLES.stack2.unlockAt);
    expect(firstSeen.get('eagle')).toBeGreaterThanOrEqual(OBSTACLES.eagle.unlockAt);
    expect(firstSeen.get('stack3')).toBeGreaterThanOrEqual(OBSTACLES.stack3.unlockAt);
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
