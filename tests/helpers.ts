import { OBSTACLES, PLAYER, STEP } from '../src/config';
import type { Game, GameEvent } from '../src/core/game';

/** Gerador previsível (mulberry32), para cada teste repetir sempre a mesma partida. */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tempo entre o segundo impulso e o ponto mais alto do pulo duplo. */
const RISE = 0.3;

/**
 * Jogador automático: calcula o pulo para o ponto mais alto cair sobre o meio do obstáculo.
 * Usa o pulo duplo nas pilhas e, com `chaseGold`, também para pegar as gemas douradas.
 */
export function autoplay(game: Game, seconds: number, chaseGold = false): GameEvent[] {
  const events: GameEvent[] = [];
  const center = PLAYER.x + PLAYER.hitbox.offsetX + PLAYER.hitbox.width / 2;

  for (let i = 0; i < Math.round(seconds / STEP) && game.phase === 'playing'; i++) {
    // A águia passa por cima de quem está no chão, então não pede pulo.
    const next = game.obstacles.find(
      (o) => o.kind !== 'eagle' && o.x + OBSTACLES[o.kind].width / 2 > center,
    );
    if (next) {
      const { width, height, ownSpeed } = OBSTACLES[next.kind];
      const middle = next.x + width / 2;
      const arrival = (middle - center) / (game.speed + ownSpeed);
      const underGold = game.gems.some((g) => g.kind === 'gold' && Math.abs(g.x - middle) < width);
      const tall = height > 100 || (chaseGold && underGold);
      const firstPress = tall ? 2 * RISE : PLAYER.jumpDuration / 2;
      const shouldPress = game.player.onGround ? arrival <= firstPress : tall && arrival <= RISE;
      if (shouldPress) events.push(...game.press());
    }
    events.push(...game.update(STEP));
  }
  return events;
}
