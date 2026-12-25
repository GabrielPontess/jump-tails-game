import { GEMS, OBSTACLES } from '../config';
import { hitboxAt, overlaps, type Rect } from './collision';
import type { Obstacle, ObstacleKind, Random } from './obstacles';

export type GemKind = keyof typeof GEMS.kinds;

export interface Gem {
  readonly kind: GemKind;
  readonly x: number;
  /** Altura da base em relação ao chão. */
  readonly altitude: number;
}

const HOSTS: readonly ObstacleKind[] = GEMS.over;

function gemHitbox({ x, altitude }: Gem): Rect {
  return hitboxAt(x, altitude, GEMS.hitbox);
}

export class GemField {
  items: readonly Gem[] = [];

  constructor(private readonly random: Random) {}

  /** Sorteia se o obstáculo que acabou de entrar terá gemas em cima. */
  spawnOver({ kind, x }: Obstacle, speed: number): void {
    if (!HOSTS.includes(kind) || this.random() >= GEMS.chance) return;

    const left = x + (OBSTACLES[kind].width - GEMS.width) / 2;
    if (this.random() < GEMS.goldChance) {
      this.items = [...this.items, { kind: 'gold', x: left, altitude: GEMS.goldAltitude }];
      return;
    }
    const { spacing, altitudes } = GEMS.trio;
    const middle = (altitudes.length - 1) / 2;
    const trio = altitudes.map((altitude, i): Gem => ({
      kind: 'common',
      x: left + (i - middle) * spacing * speed,
      altitude,
    }));
    this.items = [...this.items, ...trio];
  }

  update(dt: number, speed: number): void {
    this.items = this.items
      .map((gem) => ({ ...gem, x: gem.x - speed * dt }))
      .filter(({ x }) => x + GEMS.width > 0);
  }

  /** Tira do campo e devolve as gemas que encostam na área. */
  collect(area: Rect): readonly Gem[] {
    const touched = this.items.filter((gem) => overlaps(area, gemHitbox(gem)));
    if (touched.length > 0) this.items = this.items.filter((gem) => !touched.includes(gem));
    return touched;
  }
}
