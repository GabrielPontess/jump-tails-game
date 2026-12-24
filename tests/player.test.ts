import { beforeEach, describe, expect, it } from 'vitest';
import { PLAYER, STEP } from '../src/config';
import { Player } from '../src/core/player';

describe('Player', () => {
  let player: Player;
  beforeEach(() => {
    player = new Player();
  });

  it('atinge a altura e a duração configuradas', () => {
    player.jump();
    let peak = 0;
    let steps = 0;
    while (!player.onGround) {
      player.update(STEP);
      peak = Math.max(peak, player.altitude);
      steps++;
    }
    expect(peak).toBeGreaterThan(PLAYER.jumpHeight - 1);
    expect(peak).toBeLessThanOrEqual(PLAYER.jumpHeight);
    expect(Math.abs(steps * STEP - PLAYER.jumpDuration)).toBeLessThanOrEqual(STEP);
    expect(player.altitude).toBe(0);
  });

  it('não pula de novo no ar', () => {
    expect(player.jump()).toBe(true);
    player.update(STEP);
    expect(player.jump()).toBe(false);
  });

  it('volta a pular depois de pousar', () => {
    player.jump();
    player.update(PLAYER.jumpDuration + STEP);
    expect(player.jump()).toBe(true);
  });

  it('atravessa o chão ao perder', () => {
    player.die();
    player.update(0.1);
    expect(player.altitude).toBeGreaterThan(0);
    player.update(2);
    expect(player.altitude).toBeLessThan(0);
    expect(player.jump()).toBe(false);
  });
});
