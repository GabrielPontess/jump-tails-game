import { describe, expect, it } from 'vitest';
import { DIFFICULTY, GEMS, OBSTACLES, PLAYER, STEP, WORLD } from '../src/config';
import { overlaps } from '../src/core/collision';
import { GemField } from '../src/core/gems';
import { obstacleHitbox, SPAWN_X, type Obstacle, type ObstacleKind } from '../src/core/obstacles';
import { Player } from '../src/core/player';
import { seeded } from './helpers';

const SPEEDS = [DIFFICULTY.initialSpeed, 800, DIFFICULTY.maxSpeed];
const MOMENTS = Array.from({ length: 180 }, (_, i) => i * STEP);
const GOLD = () => 0;
/** O primeiro sorteio decide se há gema, e o segundo, se ela é dourada. */
const trio = () => {
  let calls = 0;
  return () => (calls++ % 2 === 0 ? 0 : 0.99);
};

const over = (kind: ObstacleKind): Obstacle => ({ kind, x: SPAWN_X });

/** Passa por um obstáculo com gemas apertando nos momentos dados. Devolve quantas pegou. */
function attempt(
  random: () => number,
  kind: ObstacleKind,
  speed: number,
  presses: number[],
): { collected: number; survived: boolean } {
  const field = new GemField(random);
  field.spawnOver(over(kind), speed);
  const player = new Player();
  const pending = [...presses];
  let x = SPAWN_X;
  let collected = 0;
  for (let time = 0; x > -OBSTACLES[kind].width; time += STEP) {
    if (pending[0] !== undefined && time >= pending[0]) {
      player.jump();
      pending.shift();
    }
    player.update(STEP);
    x -= speed * STEP;
    field.update(STEP, speed);
    if (overlaps(player.hitbox, obstacleHitbox({ kind, x }))) return { collected, survived: false };
    collected += field.collect(player.hitbox).length;
  }
  return { collected, survived: true };
}

describe('GemField', () => {
  it.each(['opossum', 'stack2', 'stack3'] as const)('não cria gema sobre %s', (kind) => {
    const field = new GemField(GOLD);
    field.spawnOver(over(kind), 600);
    expect(field.items).toEqual([]);
  });

  it('segue as chances da configuração', () => {
    const random = seeded(1);
    let gold = 0;
    let trios = 0;
    for (let i = 0; i < 4000; i++) {
      const field = new GemField(random);
      field.spawnOver(over('crate'), 600);
      if (field.items.length === 1) gold++;
      else if (field.items.length === 3) trios++;
    }
    expect((gold + trios) / 4000).toBeCloseTo(GEMS.chance, 1);
    expect(gold / (gold + trios)).toBeCloseTo(GEMS.goldChance, 1);
  });

  it.each(SPEEDS)('a %i px/s, toda gema nasce fora da tela', (speed) => {
    for (const random of [GOLD, trio()]) {
      const field = new GemField(random);
      field.spawnOver(over('crate'), speed);
      for (const { x } of field.items) expect(x).toBeGreaterThanOrEqual(WORLD.maxWidth);
    }
  });

  it('move com o chão e descarta o que saiu da tela', () => {
    const field = new GemField(GOLD);
    field.spawnOver(over('crate'), 600);
    const before = field.items[0]?.x ?? NaN;
    field.update(0.1, 600);
    expect(field.items[0]?.x).toBeCloseTo(before - 60);
    field.update(SPAWN_X / 600 + 1, 600);
    expect(field.items).toEqual([]);
  });

  it('entrega cada gema uma vez só', () => {
    const field = new GemField(GOLD);
    field.spawnOver(over('crate'), 600);
    const area = { x: 0, y: 0, width: 2000, height: 600 };
    expect(field.collect(area)).toHaveLength(1);
    expect(field.collect(area)).toEqual([]);
  });
});

describe.each(['crate', 'spikes'] as const)('gemas sobre %s', (kind) => {
  it.each(SPEEDS)('a %i px/s, a dourada só sai com o pulo duplo', (speed) => {
    const simple = MOMENTS.filter((first) => attempt(GOLD, kind, speed, [first]).collected > 0);
    expect(simple).toEqual([]);
    const double = MOMENTS.map((first) => attempt(GOLD, kind, speed, [first, first + 0.3]));
    expect(double.some((r) => r.survived && r.collected === 1)).toBe(true);
  });

  it.each(SPEEDS)('a %i px/s, o pulo duplo mais alto não passa por cima da dourada', (speed) => {
    const middle = SPAWN_X + OBSTACLES[kind].width / 2;
    const center = PLAYER.x + PLAYER.hitbox.offsetX + PLAYER.hitbox.width / 2;
    // Segundo aperto no auge do primeiro pulo, com o ponto mais alto em cima da gema.
    const first = (middle - center) / speed - 0.6;
    expect(attempt(GOLD, kind, speed, [first, first + 0.3])).toEqual({
      collected: 1,
      survived: true,
    });
  });

  it.each(SPEEDS)('a %i px/s, um pulo simples pega o trio inteiro', (speed) => {
    const results = MOMENTS.map((first) => attempt(trio(), kind, speed, [first]));
    const good = results.filter((r) => r.survived && r.collected === 3);
    // Pelo menos 200 ms de margem para acertar.
    expect(good.length * STEP).toBeGreaterThanOrEqual(0.2);
  });
});
