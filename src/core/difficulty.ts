import { DIFFICULTY, PLAYER } from '../config';

export function speedAt(elapsed: number): number {
  return Math.min(DIFFICULTY.initialSpeed + DIFFICULTY.acceleration * elapsed, DIFFICULTY.maxSpeed);
}

/** Menor distância entre obstáculos que ainda permite pousar, reagir e pular de novo. */
export function minGap(speed: number): number {
  return speed * (PLAYER.jumpDuration + DIFFICULTY.reactionTime);
}
