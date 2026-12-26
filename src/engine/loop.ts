/** Limite de tempo por quadro. Evita uma rajada de passos quando a aba trava ou volta. */
const MAX_FRAME = 0.25;

/** Converte o tempo variável dos quadros em passos de tamanho fixo. */
export class FixedStepper {
  private pending = 0;

  constructor(private readonly step: number) {}

  /** Quanto o desenho deve recuar do último passo para andar igual em todos os quadros. */
  get lag(): number {
    return this.step - this.pending;
  }

  /** Devolve quantos passos simular neste quadro. */
  advance(elapsed: number): number {
    this.pending += Math.min(elapsed, MAX_FRAME);
    const steps = Math.floor(this.pending / this.step);
    this.pending -= steps * this.step;
    return steps;
  }
}

/** Roda a simulação em passo fixo, então o jogo é igual em telas de 60 e 144 Hz. */
export function startLoop(step: number, update: () => void, render: (lag: number) => void): void {
  const stepper = new FixedStepper(step);
  let last: number | undefined;

  const frame = (now: number): void => {
    const steps = stepper.advance((now - (last ?? now)) / 1000);
    last = now;
    for (let i = 0; i < steps; i++) update();
    render(stepper.lag);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
