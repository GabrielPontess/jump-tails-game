import { beforeEach, describe, expect, it } from 'vitest';
import { JUMP_BUFFER, PLAYER, STEP } from '../src/config';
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

  it('permite um segundo impulso no ar, e só um', () => {
    expect(player.jump()).toBe('jump');
    player.update(STEP);
    expect(player.jump()).toBe('double');
    player.update(STEP);
    expect(player.jump()).toBeNull();
  });

  it('o segundo impulso sobe a altura configurada a partir de onde está', () => {
    player.jump();
    for (let i = 0; i < 10; i++) player.update(STEP);
    const start = player.altitude;
    player.jump();
    let peak = 0;
    while (!player.onGround) {
      player.update(STEP);
      peak = Math.max(peak, player.altitude);
    }
    expect(peak - start).toBeGreaterThan(PLAYER.doubleJumpHeight - 1);
    expect(peak - start).toBeLessThanOrEqual(PLAYER.doubleJumpHeight);
  });

  it('recarrega os dois pulos ao pousar', () => {
    player.jump();
    player.jump();
    player.update(2);
    expect(player.onGround).toBe(true);
    expect(player.jump()).toBe('jump');
    expect(player.jump()).toBe('double');
  });

  /** Gasta os dois pulos e aperta de novo quando falta `early` segundos para pousar. */
  function pressBeforeLanding(early: number): string | null {
    const probe = new Player();
    probe.jump();
    probe.jump();
    let flight = 0;
    for (; !probe.onGround; flight++) probe.update(STEP);

    player.jump();
    player.jump();
    const pressAt = flight - Math.round(early / STEP);
    for (let i = 1; i <= flight; i++) {
      const landed = player.update(STEP);
      if (i === pressAt) expect(player.jump()).toBeNull();
      if (landed) return landed;
    }
    return null;
  }

  it('guarda o pulo apertado pouco antes de pousar', () => {
    expect(pressBeforeLanding(JUMP_BUFFER / 2)).toBe('jump');
    expect(player.onGround).toBe(false);
    expect(player.jump()).toBe('double');
  });

  it('esquece o pulo apertado cedo demais', () => {
    expect(pressBeforeLanding(JUMP_BUFFER * 2)).toBeNull();
    expect(player.onGround).toBe(true);
  });

  it('atravessa o chão ao perder', () => {
    player.die();
    player.update(0.1);
    expect(player.altitude).toBeGreaterThan(0);
    player.update(2);
    expect(player.altitude).toBeLessThan(0);
    expect(player.jump()).toBeNull();
  });
});
