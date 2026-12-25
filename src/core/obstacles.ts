import { DIFFICULTY, OBSTACLES, PLAYER, WORLD } from '../config';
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

/**
 * Distância extra antes de um obstáculo, por dois motivos:
 * - os que correm se aproximam do obstáculo da frente no caminho até o jogador;
 * - os altos exigem começar o pulo mais cedo.
 */
function approachGap(kind: ObstacleKind, speed: number): number {
  const { ownSpeed, leadTime } = OBSTACLES[kind];
  const catchUp = ((WORLD.width - PLAYER.x) * ownSpeed) / (speed + ownSpeed);
  return catchUp + leadTime * speed;
}

export class ObstacleField {
  items: readonly Obstacle[] = [];
  /** Distância que falta percorrer até o próximo obstáculo entrar. */
  private untilNext = 0;
  private elapsed = 0;
  private nextKind: ObstacleKind;

  constructor(private readonly random: Random) {
    this.nextKind = this.pickKind();
  }

  update(dt: number, speed: number): void {
    this.elapsed += dt;
    this.items = this.items
      .map(({ kind, x }) => ({ kind, x: x - (speed + OBSTACLES[kind].ownSpeed) * dt }))
      .filter(({ kind, x }) => x + OBSTACLES[kind].width > 0);

    this.untilNext -= speed * dt;
    if (this.untilNext <= 0) this.spawn(speed);
  }

  private spawn(speed: number): void {
    const kind = this.nextKind;
    this.items = [...this.items, { kind, x: WORLD.width }];

    const extra = this.random() * DIFFICULTY.maxExtraTime * speed;
    this.nextKind = this.pickKind();
    this.untilNext =
      OBSTACLES[kind].width + minGap(speed) + extra + approachGap(this.nextKind, speed);
  }

  private pickKind(): ObstacleKind {
    const unlocked = KINDS.filter((kind) => this.elapsed >= OBSTACLES[kind].unlockAt);
    return unlocked[Math.floor(this.random() * unlocked.length)] ?? 'crate';
  }
}
