import { assetUrl } from './assets';

const EFFECTS = { jump: 'no.mp3', death: 'screaming.mp3', record: 'got-it.mp3' } as const;

export type Effect = keyof typeof EFFECTS;

/** Notas dos sons gerados por código, em Hz. */
const MELODIES = {
  gem: [988, 1319],
  gold: [1047, 1319, 1568, 2093],
} as const;

type Melody = keyof typeof MELODIES;

const NOTE_DURATION = 0.07;
/** Mais alto que a trilha e mais baixo que o pulo, que toca junto. */
const MELODY_VOLUME = 0.22;

/**
 * Efeitos usam Web Audio, que toca sem atraso e pode sobrepor sons.
 * A trilha usa um elemento de áudio, que toca enquanto baixa.
 */
export class GameAudio {
  private context: AudioContext | undefined;
  private readonly buffers = new Map<Effect, AudioBuffer>();
  private readonly music = new Audio();
  private musicWanted = false;

  constructor(private muted: boolean) {
    this.music.preload = 'none';
    this.music.src = assetUrl('audio/soundtrack.mp3');
    this.music.loop = true;
    this.music.volume = 0.25;
  }

  /** Chame em um gesto da pessoa: antes disso, o navegador bloqueia o som. */
  unlock(): void {
    if (!this.context) {
      this.context = new AudioContext();
      void this.loadEffects(this.context);
    }
    if (this.context.state === 'suspended') this.context.resume().catch(ignore);
    if (this.musicWanted && this.music.paused) this.playMusic();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.music.pause();
    else if (this.musicWanted) this.playMusic();
  }

  /** `rate` acima de 1 deixa o som mais agudo e mais curto. */
  play(effect: Effect, rate = 1): void {
    const buffer = this.buffers.get(effect);
    if (this.muted || !buffer || this.context?.state !== 'running') return;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(this.context.destination);
    source.start();
  }

  /** Toca as notas da melodia em sequência, geradas na hora. A última ressoa até sumir. */
  playMelody(melody: Melody): void {
    const { context } = this;
    if (this.muted || context?.state !== 'running') return;
    const notes = MELODIES[melody];
    const start = context.currentTime;
    const lastNote = start + (notes.length - 1) * NOTE_DURATION;
    const end = lastNote + 0.35;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = 'square';
    notes.forEach((pitch, i) => {
      oscillator.frequency.setValueAtTime(pitch, start + i * NOTE_DURATION);
    });
    volume.gain.setValueAtTime(MELODY_VOLUME, start);
    volume.gain.setValueAtTime(MELODY_VOLUME, lastNote);
    volume.gain.exponentialRampToValueAtTime(0.001, end);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end);
  }

  /** Com o som desligado, só anota o pedido: tocar em silêncio baixaria a trilha à toa. */
  playMusic(): void {
    this.musicWanted = true;
    if (!this.muted) this.music.play().catch(ignore);
  }

  pauseMusic(): void {
    this.musicWanted = false;
    this.music.pause();
  }

  stopMusic(): void {
    this.pauseMusic();
    this.music.currentTime = 0;
  }

  private async loadEffects(context: AudioContext): Promise<void> {
    const names = Object.keys(EFFECTS) as Effect[];
    await Promise.allSettled(
      names.map(async (name) => {
        const response = await fetch(assetUrl(`audio/${EFFECTS[name]}`));
        this.buffers.set(name, await context.decodeAudioData(await response.arrayBuffer()));
      }),
    );
  }
}

/** Som é complemento: se o navegador recusar, o jogo segue mudo. */
function ignore(): void {
  // Nada a fazer.
}
