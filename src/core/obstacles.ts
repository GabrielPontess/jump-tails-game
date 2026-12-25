import { DIFFICULTY, OBSTACLES, WORLD } from '../config';
import { hitboxAt, type Rect } from './collision';
import { minGap } from './difficulty';

export type ObstacleKind = keyof typeof OBSTACLES;

export interface Obstacle {
  readonly kind: ObstacleKind;
  readonly x: number;
}

/** Devolve um número em [0, 1), como `Math.random`. */
export type Random = () => number;

const KINDS = Object.keys(OBSTACLES) as ObstacleKind[];

export function obstacleHitbox({ kind, x }: Obstacle): Rect {
  return hitboxAt(x, 0, OBSTACLES[kind].hitbox);
}

export class ObstacleField {
  items: readonly Obstacle[] = [];
  /** Distância que falta percorrer até o próximo obstáculo entrar. */
  private untilNext = 0;

  constructor(private readonly random: Random) {}

  update(dt: number, speed: number): void {
    const moved = speed * dt;
    this.items = this.items
      .map(({ kind, x }) => ({ kind, x: x - moved }))
      .filter(({ kind, x }) => x + OBSTACLES[kind].width > 0);

    this.untilNext -= moved;
    if (this.untilNext <= 0) this.spawn(speed);
  }

  private spawn(speed: number): void {
    const kind = KINDS[Math.floor(this.random() * KINDS.length)] ?? 'crate';
    this.items = [...this.items, { kind, x: WORLD.width }];
    const extra = this.random() * DIFFICULTY.maxExtraTime * speed;
    this.untilNext = OBSTACLES[kind].width + minGap(speed) + extra;
  }
}
