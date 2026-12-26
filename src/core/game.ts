import { GEMS, POINTS_PER_SECOND, RESTART_DELAY, RESUME_DELAY } from '../config';
import { overlaps } from './collision';
import { speedAt } from './difficulty';
import { GemField, type Gem } from './gems';
import { obstacleHitbox, ObstacleField, type Obstacle, type Random } from './obstacles';
import { Player } from './player';

export type Phase = 'ready' | 'playing' | 'paused' | 'resuming' | 'gameOver';
export type GameEvent =
  | 'started'
  | 'resumed'
  | 'jumped'
  | 'doubleJumped'
  | 'gemCollected'
  | 'goldCollected'
  | 'recordBeaten'
  | 'died';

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
  /** Segundos que faltam para voltar da pausa. */
  countdown = 0;
  /** Gemas recolhidas na partida. */
  gemCount = 0;

  private readonly random: Random;
  private field: ObstacleField;
  private gemField: GemField;
  private elapsed = 0;
  private gemPoints = 0;

  constructor({ best = 0, random = Math.random }: GameOptions = {}) {
    this.best = best;
    this.random = random;
    this.field = new ObstacleField(random);
    this.gemField = new GemField(random);
  }

  get score(): number {
    return Math.floor(this.elapsed * POINTS_PER_SECOND) + this.gemPoints;
  }

  get speed(): number {
    return speedAt(this.elapsed);
  }

  get obstacles(): readonly Obstacle[] {
    return this.field.items;
  }

  get gems(): readonly Gem[] {
    return this.gemField.items;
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
        this.phase = 'resuming';
        this.countdown = RESUME_DELAY;
        return [];
      case 'resuming':
        return [];
      case 'gameOver':
        return this.canRestart ? this.start() : [];
    }
  }

  pause(): void {
    if (this.phase === 'playing' || this.phase === 'resuming') this.phase = 'paused';
  }

  update(dt: number): GameEvent[] {
    if (this.phase === 'gameOver') {
      this.sinceGameOver += dt;
      this.player.update(dt);
      return [];
    }
    if (this.phase === 'resuming') return this.countDown(dt);
    return this.phase === 'playing' ? this.advance(dt) : [];
  }

  private countDown(dt: number): GameEvent[] {
    this.countdown -= dt;
    if (this.countdown > 0) return [];
    this.phase = 'playing';
    return ['resumed'];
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
    this.gemField = new GemField(this.random);
    this.elapsed = 0;
    this.gemPoints = 0;
    this.gemCount = 0;
    this.sinceGameOver = 0;
    this.isNewBest = false;
    return ['started'];
  }

  private advance(dt: number): GameEvent[] {
    const events: GameEvent[] = [];
    this.elapsed += dt;
    this.distance += this.speed * dt;
    if (this.player.update(dt)) events.push('jumped');
    this.gemField.update(dt, this.speed);
    const spawned = this.field.update(dt, this.speed);
    if (spawned) this.gemField.spawnOver(spawned, this.speed);

    // Quem bate não leva a gema do mesmo instante.
    const hit = this.obstacles.some((o) => overlaps(this.player.hitbox, obstacleHitbox(o)));
    if (!hit) events.push(...this.collectGems());

    if (this.score > this.best) {
      // Na primeira partida não há recorde a bater, então não há o que comemorar.
      if (!this.isNewBest && this.best > 0) events.push('recordBeaten');
      this.isNewBest = true;
      this.best = this.score;
    }

    if (hit) {
      this.phase = 'gameOver';
      this.player.die();
      events.push('died');
    }
    return events;
  }

  private collectGems(): GameEvent[] {
    return this.gemField.collect(this.player.hitbox).map(({ kind }) => {
      this.gemCount++;
      this.gemPoints += GEMS.kinds[kind].points;
      return kind === 'gold' ? 'goldCollected' : 'gemCollected';
    });
  }
}
