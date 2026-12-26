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

  it.each([60, 75, 144])('a %i Hz, o desenho anda igual em todos os quadros', (hz) => {
    const stepper = new FixedStepper(STEP);
    let steps = 0;
    let last: number | undefined;
    for (let i = 0; i < hz * 5; i++) {
      steps += stepper.advance(1 / hz);
      expect(stepper.lag).toBeGreaterThan(-1e-9);
      expect(stepper.lag).toBeLessThanOrEqual(STEP + 1e-9);
      const drawn = steps * STEP - stepper.lag;
      if (last !== undefined) expect(drawn - last).toBeCloseTo(1 / hz, 6);
      last = drawn;
    }
  });

  it('limita o salto depois de uma travada', () => {
    expect(new FixedStepper(STEP).advance(30)).toBeLessThanOrEqual(15);
  });
});
