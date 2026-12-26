import { JUMP_BUFFER, PLAYER } from '../config';
import { hitboxAt, type Rect } from './collision';

// Gravidade e impulso saem da altura e da duração desejadas, que são mais fáceis de ajustar.
const GRAVITY = (8 * PLAYER.jumpHeight) / PLAYER.jumpDuration ** 2;
const JUMP_VELOCITY = (4 * PLAYER.jumpHeight) / PLAYER.jumpDuration;

const DOUBLE_JUMP_VELOCITY = Math.sqrt(2 * GRAVITY * PLAYER.doubleJumpHeight);

export type Jump = 'jump' | 'double';

export class Player {
  /** Altura dos pés em relação ao chão. Fica negativa quando o jogador cai da tela. */
  altitude = 0;
  onGround = true;
  /** Altura no passo anterior. O desenho usa as duas para ficar entre elas. */
  previousAltitude = 0;
  private alive = true;
  private canDouble = false;
  private velocity = 0;
  /** Por quanto tempo o pulo apertado cedo demais ainda vale. */
  private buffered = 0;

  get hitbox(): Rect {
    return hitboxAt(PLAYER.x, this.altitude, PLAYER.hitbox);
  }

  /** Pula do chão ou, uma vez por salto, no ar. Devolve o pulo que aconteceu. */
  jump(): Jump | null {
    if (!this.alive) return null;
    if (this.onGround) {
      this.velocity = JUMP_VELOCITY;
      this.onGround = false;
      this.canDouble = true;
      return 'jump';
    }
    if (!this.canDouble) {
      this.buffered = JUMP_BUFFER;
      return null;
    }
    this.velocity = DOUBLE_JUMP_VELOCITY;
    this.canDouble = false;
    return 'double';
  }

  die(): void {
    this.alive = false;
    this.onGround = false;
    this.velocity = PLAYER.deathImpulse;
  }

  /** Devolve o pulo guardado, se ele sair neste passo. */
  update(dt: number): Jump | null {
    this.previousAltitude = this.altitude;
    if (this.onGround) return null;
    this.buffered -= dt;
    this.altitude += this.velocity * dt - (GRAVITY * dt ** 2) / 2;
    this.velocity -= GRAVITY * dt;

    if (this.alive && this.altitude <= 0) {
      this.altitude = 0;
      this.velocity = 0;
      this.onGround = true;
      if (this.buffered > 0) {
        this.buffered = 0;
        return this.jump();
      }
    }
    return null;
  }
}
