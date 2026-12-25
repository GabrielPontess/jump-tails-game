/** Todos os números do jogo. Distâncias em pixels do mundo, tempos em segundos. */

export const WORLD = { width: 800, height: 600, groundHeight: 45 } as const;

export const STEP = 1 / 60;

export const PLAYER = {
  x: 120,
  width: 82,
  height: 98,
  jumpHeight: 150,
  jumpDuration: 0.65,
  /** Impulso para cima na animação de derrota. */
  deathImpulse: 600,
  /** Área de colisão, menor que o desenho: ignora a cauda e o espaço vazio do sprite. */
  hitbox: { offsetX: 20, offsetY: 0, width: 42, height: 60 },
} as const;

export const OBSTACLES = {
  pipe: {
    width: 80,
    height: 80,
    hitbox: { offsetX: 6, offsetY: 0, width: 68, height: 76 },
  },
  spikes: {
    width: 78,
    height: 40,
    hitbox: { offsetX: 10, offsetY: 0, width: 58, height: 32 },
  },
} as const;

export const DIFFICULTY = {
  initialSpeed: 587,
  maxSpeed: 1000,
  /** Quanto a velocidade sobe a cada segundo. */
  acceleration: 7,
  /** Folga para reagir entre pousar e pular de novo. */
  reactionTime: 0.35,
  /** Tempo extra máximo, sorteado, entre dois obstáculos. */
  maxExtraTime: 0.9,
} as const;

export const POINTS_PER_SECOND = 10;

/** Espera antes de aceitar o reinício, para um toque atrasado não pular a tela final. */
export const RESTART_DELAY = 0.5;
