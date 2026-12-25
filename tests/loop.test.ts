import { describe, expect, it } from 'vitest';
import { STEP } from '../src/config';
import { FixedStepper } from '../src/engine/loop';

function stepsIn(seconds: number, hz: number): number {
  const stepper = new FixedStepper(STEP);
  let steps = 0;
  for (let i = 0; i < seconds * hz; i++) steps += stepper.advance(1 / hz);
  return steps;
}

describe('FixedStepper', () => {
  it.each([30, 60, 75, 144])('simula o mesmo tempo a %i Hz', (hz) => {
    expect(Math.abs(stepsIn(10, hz) - 600)).toBeLessThanOrEqual(1);
  });

  it('limita o salto depois de uma travada', () => {
    expect(new FixedStepper(STEP).advance(30)).toBeLessThanOrEqual(15);
  });
});
