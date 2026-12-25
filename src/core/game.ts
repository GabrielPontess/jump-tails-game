import { POINTS_PER_SECOND, RESTART_DELAY } from '../config';
import { overlaps } from './collision';
import { speedAt } from './difficulty';
import { obstacleHitbox, ObstacleField, type Obstacle, type Random } from './obstacles';
import { Player } from './player';

export type Phase = 'ready' | 'playing' | 'paused' | 'gameOver';
export type GameEvent = 'started' | 'resumed' | 'jumped' | 'doubleJumped' | 'recordBeaten' | 'died';

interface GameOptions {
  best?: number;
  random?: Random;
}

/**
 * Regras do jogo, sem DOM, canvas ou áudio. Quem usa a classe chama `press` e `update`
 * e reage aos eventos devolvidos.
 */
export class Game {
  phase: Phase = 'ready';
  best: number;
  isNewBest = false;
  player = new Player();
  /** Distância total percorrida. Move o cenário. */
  distance = 0;
  /** Segundos desde a derrota. */
  sinceGameOver = 0;

  private readonly random: Random;
  private field: ObstacleField;
  private elapsed = 0;

  constructor({ best = 0, random = Math.random }: GameOptions = {}) {
    this.best = best;
    this.random = random;
    this.field = new ObstacleField(random);
  }

  get score(): number {
    return Math.floor(this.elapsed * POINTS_PER_SECOND);
  }

  get speed(): number {
    return speedAt(this.elapsed);
  }

  get obstacles(): readonly Obstacle[] {
    return this.field.items;
  }

  get canRestart(): boolean {
    return this.phase === 'gameOver' && this.sinceGameOver >= RESTART_DELAY;
  }

  /** O jogo tem um comando só. O efeito depende da fase. */
  press(): GameEvent[] {
    switch (this.phase) {
      case 'ready':
        return this.start();
      case 'playing':
        return this.jump();
      case 'paused':
        this.phase = 'playing';
        return ['resumed'];
      case 'gameOver':
        return this.canRestart ? this.start() : [];
    }
  }

  pause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
  }

  update(dt: number): GameEvent[] {
    if (this.phase === 'gameOver') {
      this.sinceGameOver += dt;
      this.player.update(dt);
      return [];
    }
    return this.phase === 'playing' ? this.advance(dt) : [];
  }

  private jump(): GameEvent[] {
    const jump = this.player.jump();
    if (!jump) return [];
    return [jump === 'double' ? 'doubleJumped' : 'jumped'];
  }

  private start(): GameEvent[] {
    this.phase = 'playing';
    this.player = new Player();
    this.field = new ObstacleField(this.random);
    this.elapsed = 0;
    this.sinceGameOver = 0;
    this.isNewBest = false;
    return ['started'];
  }

  private advance(dt: number): GameEvent[] {
    const events: GameEvent[] = [];
    this.elapsed += dt;
    this.distance += this.speed * dt;
    this.player.update(dt);
    this.field.update(dt, this.speed);

    if (this.score > this.best) {
      // Na primeira partida não há recorde a bater, então não há o que comemorar.
      if (!this.isNewBest && this.best > 0) events.push('recordBeaten');
      this.isNewBest = true;
      this.best = this.score;
    }

    if (this.obstacles.some((o) => overlaps(this.player.hitbox, obstacleHitbox(o)))) {
      this.phase = 'gameOver';
      this.player.die();
      events.push('died');
    }
    return events;
  }
}
