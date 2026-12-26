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

/**
 * Onde os obstáculos nascem. Fica fora da tela mais larga e é igual para todos, então o
 * formato da tela não muda a partida.
 */
export const SPAWN_X = WORLD.maxWidth + WORLD.spawnMargin;

const KINDS = Object.keys(OBSTACLES) as ObstacleKind[];

export function obstacleHitbox({ kind, x }: Obstacle): Rect {
  const { altitude, hitbox } = OBSTACLES[kind];
  return hitboxAt(x, altitude, hitbox);
}

/**
 * Distância extra antes de um obstáculo, por dois motivos:
 * - os que correm se aproximam do obstáculo da frente no caminho até o jogador;
 * - os altos exigem começar o pulo mais cedo.
 */
function approachGap(kind: ObstacleKind, speed: number): number {
  const { ownSpeed, leadTime } = OBSTACLES[kind];
  const catchUp = ((SPAWN_X - PLAYER.x) * ownSpeed) / (speed + ownSpeed);
  return catchUp + leadTime * speed;
}

/** O primeiro nasce mais perto, para a partida não começar com uma espera longa. */
function firstX(kind: ObstacleKind, speed: number): number {
  const approach = speed + OBSTACLES[kind].ownSpeed;
  return Math.min(SPAWN_X, PLAYER.x + approach * DIFFICULTY.firstArrival);
}

export class ObstacleField {
  items: readonly Obstacle[] = [];
  /** Distância que falta percorrer até o próximo obstáculo entrar. */
  private untilNext = 0;
  private elapsed = 0;
  private isFirst = true;
  private nextKind: ObstacleKind;

  constructor(private readonly random: Random) {
    this.nextKind = this.pickKind();
  }

  /** Devolve o obstáculo que acabou de entrar, se houver. */
  update(dt: number, speed: number): Obstacle | null {
    this.elapsed += dt;
    this.items = this.items
      .map(({ kind, x }) => ({ kind, x: x - (speed + OBSTACLES[kind].ownSpeed) * dt }))
      .filter(({ kind, x }) => x + OBSTACLES[kind].width > 0);

    this.untilNext -= speed * dt;
    return this.untilNext <= 0 ? this.spawn(speed) : null;
  }

  private spawn(speed: number): Obstacle {
    const kind = this.nextKind;
    const obstacle = { kind, x: this.isFirst ? firstX(kind, speed) : SPAWN_X };
    this.isFirst = false;
    this.items = [...this.items, obstacle];

    const extra = this.random() * DIFFICULTY.maxExtraTime * speed;
    this.nextKind = this.pickKind();
    this.untilNext =
      OBSTACLES[kind].width + minGap(speed) + extra + approachGap(this.nextKind, speed);
    return obstacle;
  }

  private pickKind(): ObstacleKind {
    const unlocked = KINDS.filter((kind) => this.elapsed >= OBSTACLES[kind].unlockAt);
    return unlocked[Math.floor(this.random() * unlocked.length)] ?? 'crate';
  }
}
