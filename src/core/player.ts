import { PLAYER } from '../config';
import { hitboxAt, type Rect } from './collision';

// Gravidade e impulso saem da altura e da duração desejadas, que são mais fáceis de ajustar.
const GRAVITY = (8 * PLAYER.jumpHeight) / PLAYER.jumpDuration ** 2;
const JUMP_VELOCITY = (4 * PLAYER.jumpHeight) / PLAYER.jumpDuration;

export class Player {
  /** Altura dos pés em relação ao chão. Fica negativa quando o jogador cai da tela. */
  altitude = 0;
  onGround = true;
  private alive = true;
  private velocity = 0;

  get hitbox(): Rect {
    return hitboxAt(PLAYER.x, this.altitude, PLAYER.hitbox);
  }

  /** Devolve se o pulo aconteceu. */
  jump(): boolean {
    if (!this.onGround || !this.alive) return false;
    this.velocity = JUMP_VELOCITY;
    this.onGround = false;
    return true;
  }

  die(): void {
    this.alive = false;
    this.onGround = false;
    this.velocity = PLAYER.deathImpulse;
  }

  update(dt: number): void {
    if (this.onGround) return;
    this.altitude += this.velocity * dt - (GRAVITY * dt ** 2) / 2;
    this.velocity -= GRAVITY * dt;

    if (this.alive && this.altitude <= 0) {
      this.altitude = 0;
      this.velocity = 0;
      this.onGround = true;
    }
  }
}
