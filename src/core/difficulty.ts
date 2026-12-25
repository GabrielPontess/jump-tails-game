import { DIFFICULTY, PLAYER } from '../config';

/** Sobe rápido no começo e cada vez mais devagar perto do limite, sem um salto ou uma parada. */
export function speedAt(elapsed: number): number {
  const { initialSpeed, maxSpeed, rampTime } = DIFFICULTY;
  return maxSpeed - (maxSpeed - initialSpeed) * Math.exp(-elapsed / rampTime);
}

/** Menor distância entre obstáculos que ainda permite pousar, reagir e pular de novo. */
export function minGap(speed: number): number {
  return speed * (PLAYER.jumpDuration + DIFFICULTY.reactionTime);
}
