import { describe, expect, it } from 'vitest';
import {
  GEMS,
  JUMP_BUFFER,
  POINTS_PER_SECOND,
  RESTART_DELAY,
  RESUME_DELAY,
  STEP,
} from '../src/config';
import { Game, type GameEvent } from '../src/core/game';
import { autoplay, seeded } from './helpers';

function run(game: Game, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...game.update(STEP));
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

  it('emite o pulo, o pulo duplo e ignora o terceiro comando', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    expect(game.press()).toEqual(['jumped']);
    game.update(STEP);
    expect(game.press()).toEqual(['doubleJumped']);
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
    game.press();
    expect(run(game, RESUME_DELAY + 2 * STEP)).toContain('resumed');
    expect(game.phase).toBe('playing');
  });

  it('conta antes de voltar da pausa, com tudo parado', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    run(game, 1.5);
    const { distance, score } = game;
    const obstacles = [...game.obstacles];
    expect(obstacles).not.toHaveLength(0);
    game.pause();
    expect(game.press()).toEqual([]);
    expect(game.phase).toBe('resuming');
    expect(game.countdown).toBe(RESUME_DELAY);

    expect(run(game, RESUME_DELAY - 2 * STEP)).toEqual([]);
    expect(game.press()).toEqual([]);
    expect(game.phase).toBe('resuming');
    expect({ distance: game.distance, score: game.score }).toEqual({ distance, score });
    expect(game.obstacles).toEqual(obstacles);
    expect(game.player.onGround).toBe(true);
  });

  it('pausar durante a contagem recomeça a contagem', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    game.pause();
    game.press();
    run(game, 1);
    game.pause();
    expect(game.phase).toBe('paused');
    game.press();
    expect(game.countdown).toBe(RESUME_DELAY);
  });

  it('avisa quando o pulo guardado sai ao pousar', () => {
    const game = new Game({ random: () => 0 });
    game.press();
    game.press();
    game.press();
    const events: GameEvent[] = [];
    while (!game.player.onGround && game.phase === 'playing' && !events.includes('jumped')) {
      if (game.player.altitude < 20) game.press();
      events.push(...game.update(STEP));
    }
    expect(JUMP_BUFFER).toBeGreaterThan(STEP);
    expect(events).toEqual(['jumped']);
  });

  it.each(Array.from({ length: 20 }, (_, i) => i + 1))(
    'é possível sobreviver 2 minutos (semente %i)',
    (seed) => {
      const game = new Game({ random: seeded(seed) });
      game.press();
      let sawEagle = false;
      for (let second = 0; second < 120; second++) {
        autoplay(game, 1);
        sawEagle ||= game.obstacles.some(({ kind }) => kind === 'eagle');
      }
      expect(game.phase).toBe('playing');
      expect(sawEagle).toBe(true);
    },
  );

  it.each(Array.from({ length: 20 }, (_, i) => i + 1))(
    'é possível buscar as douradas e sobreviver 2 minutos (semente %i)',
    (seed) => {
      const game = new Game({ random: seeded(seed) });
      game.press();
      const events = autoplay(game, 120, true);
      expect(game.phase).toBe('playing');
      expect(events).toContain('goldCollected');
    },
  );

  it('soma as gemas ao placar e zera ao reiniciar', () => {
    const game = new Game({ random: seeded(1) });
    game.press();
    const events = autoplay(game, 30, true);
    const gems = events.filter((e) => e === 'gemCollected').length;
    const gold = events.filter((e) => e === 'goldCollected').length;
    expect(gems).toBeGreaterThan(0);
    expect(gold).toBeGreaterThan(0);
    expect(game.gemCount).toBe(gems + gold);
    const fromTime = game.score - gems * GEMS.kinds.common.points - gold * GEMS.kinds.gold.points;
    expect(Math.abs(fromTime - 30 * POINTS_PER_SECOND)).toBeLessThanOrEqual(1);

    run(game, 5);
    expect(game.phase).toBe('gameOver');
    game.press();
    expect(game.score).toBe(0);
    expect(game.gemCount).toBe(0);
    expect(game.gems).toEqual([]);
  });

  it('uma gema também pode bater o recorde', () => {
    // Sorteio 0: sempre caixa com gema dourada. O tempo sozinho não chega a 30 pontos.
    const game = new Game({ best: 30, random: () => 0 });
    game.press();
    const events: GameEvent[] = [];
    while (!events.includes('goldCollected') && game.phase === 'playing') {
      events.push(...autoplay(game, STEP, true));
    }
    expect(events.slice(-2)).toEqual(['goldCollected', 'recordBeaten']);
    expect(game.best).toBe(game.score);
  });

  it.each([0, 0.5, 0.99])('é possível sobreviver no sorteio extremo %f', (value) => {
    const game = new Game({ random: () => value });
    game.press();
    autoplay(game, 120);
    expect(game.phase).toBe('playing');
  });
});
