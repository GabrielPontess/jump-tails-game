import { describe, expect, it } from 'vitest';
import { OBSTACLES, PLAYER, POINTS_PER_SECOND, RESTART_DELAY, STEP } from '../src/config';
import { Game, type GameEvent } from '../src/core/game';

/** Gerador previsível (mulberry32), para cada teste repetir sempre a mesma partida. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function run(game: Game, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...game.update(STEP));
  return events;
}

/** Jogador automático: pula para o meio do salto cair sobre o meio do obstáculo. */
function autoplay(game: Game, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  const center = PLAYER.x + PLAYER.hitbox.offsetX + PLAYER.hitbox.width / 2;
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const next = game.obstacles.find((o) => o.x + OBSTACLES[o.kind].width / 2 > center);
    if (next) {
      const distance = next.x + OBSTACLES[next.kind].width / 2 - center;
      const approach = game.speed + OBSTACLES[next.kind].ownSpeed;
      if (distance <= (approach * PLAYER.jumpDuration) / 2) events.push(...game.press());
    }
    events.push(...game.update(STEP));
    if (game.phase !== 'playing') break;
  }
  return events;
}

function lost(best = 0): Game {
  const game = new Game({ best, random: () => 0 });
  game.press();
  run(game, 3);
  expect(game.phase).toBe('gameOver');
  return game;
}

describe('Game', () => {
  it('espera o primeiro comando para começar', () => {
    const game = new Game({ random: () => 0 });
    run(game, 5);
    expect(game.phase).toBe('ready');
    expect(game.score).toBe(0);
    expect(game.press()).toEqual(['started']);
    expect(game.phase).toBe('playing');
  });

  it('soma pontos com o tempo', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    run(game, 1.02);
    expect(game.score).toBe(POINTS_PER_SECOND);
  });

  it('emite o pulo uma vez e ignora comandos no ar', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    expect(game.press()).toEqual(['jumped']);
    game.update(STEP);
    expect(game.press()).toEqual([]);
  });

  it('termina ao bater e congela o placar', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    const events = run(game, 3);
    expect(events.filter((e) => e === 'died')).toHaveLength(1);
    const score = game.score;
    run(game, 2);
    expect(game.score).toBe(score);
  });

  it('só reinicia depois da espera, com o estado limpo', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    while (game.phase === 'playing') game.update(STEP);
    expect(game.press()).toEqual([]);
    run(game, RESTART_DELAY + STEP);
    expect(game.press()).toEqual(['started']);
    expect(game.score).toBe(0);
    expect(game.obstacles).toHaveLength(0);
    expect(game.player.altitude).toBe(0);
  });

  it('atualiza o recorde só quando ele é superado', () => {
    const first = lost();
    expect(first.isNewBest).toBe(true);
    expect(first.best).toBe(first.score);

    const second = lost(9999);
    expect(second.isNewBest).toBe(false);
    expect(second.best).toBe(9999);
  });

  it('avisa uma única vez ao passar o recorde anterior', () => {
    const game = new Game({ best: 5, random: seeded(1) });
    game.press();
    expect(autoplay(game, 5).filter((e) => e === 'recordBeaten')).toHaveLength(1);
  });

  it('pausa e retoma sem perder a partida', () => {
    const game = new Game({ random: () => 0 });
    game.pause();
    expect(game.phase).toBe('ready');
    game.press();
    run(game, 0.5);
    const score = game.score;
    game.pause();
    run(game, 10);
    expect(game.phase).toBe('paused');
    expect(game.score).toBe(score);
    expect(game.press()).toEqual(['resumed']);
    expect(game.phase).toBe('playing');
  });

  it.each([1, 2, 3, 4, 5])('é possível sobreviver 2 minutos (semente %i)', (seed) => {
    const game = new Game({ random: seeded(seed) });
    game.press();
    autoplay(game, 120);
    expect(game.phase).toBe('playing');
  });

  it.each([0, 0.5, 0.99])('é possível sobreviver no sorteio extremo %f', (value) => {
    const game = new Game({ random: () => value });
    game.press();
    autoplay(game, 120);
    expect(game.phase).toBe('playing');
  });
});
