/** Todos os números do jogo. Distâncias em pixels do mundo, tempos em segundos. */

/** Endereço que vai na imagem e na mensagem do resultado. */
export const GAME_URL = 'https://gabrielpontess.github.io/jump-tails-game/';

export const WORLD = {
  width: 800,
  /** Quanto do mundo aparece na tela mais larga, um celular 21:9 deitado. */
  maxWidth: 1400,
  height: 600,
  groundHeight: 48,
  /** Distância depois da borda da tela mais larga em que tudo nasce. Cabe a primeira gema do trio. */
  spawnMargin: 120,
} as const;

/** Cada pixel da arte ocupa 2x2 pixels do mundo. */
export const ART_SCALE = 2;

export const STEP = 1 / 60;

export const PLAYER = {
  x: 120,
  width: 82,
  height: 98,
  jumpHeight: 150,
  jumpDuration: 0.65,
  /** Quanto o segundo impulso sobe, a partir de onde o jogador está. */
  doubleJumpHeight: 130,
  /** Impulso para cima na animação de derrota. */
  deathImpulse: 600,
  /** Área de colisão, menor que o desenho: ignora a cauda e o espaço vazio do sprite. */
  hitbox: { offsetX: 20, offsetY: 0, width: 42, height: 60 },
} as const;

/** Um pulo apertado até este tempo antes de pousar sai assim que Tails toca o chão. */
export const JUMP_BUFFER = 0.1;

/**
 * - `altitude`: altura da base do desenho em relação ao chão.
 * - `ownSpeed`: velocidade do obstáculo em direção ao jogador, somada à do chão.
 * - `unlockAt`: segundo da partida em que o obstáculo passa a ser sorteado.
 * - `leadTime`: segundos a mais antes dele, para dar tempo de ganhar altura.
 */
export const OBSTACLES = {
  crate: {
    width: 64,
    height: 64,
    altitude: 0,
    ownSpeed: 0,
    unlockAt: 0,
    leadTime: 0,
    hitbox: { offsetX: 4, offsetY: 0, width: 56, height: 60 },
  },
  spikes: {
    width: 90,
    height: 20,
    altitude: 0,
    ownSpeed: 0,
    unlockAt: 0,
    leadTime: 0,
    hitbox: { offsetX: 6, offsetY: 0, width: 78, height: 16 },
  },
  opossum: {
    width: 72,
    height: 56,
    altitude: 0,
    ownSpeed: 160,
    unlockAt: 0,
    leadTime: 0,
    hitbox: { offsetX: 8, offsetY: 0, width: 50, height: 36 },
  },
  stack2: {
    width: 64,
    height: 128,
    altitude: 0,
    ownSpeed: 0,
    unlockAt: 15,
    leadTime: 0.15,
    hitbox: { offsetX: 4, offsetY: 0, width: 56, height: 124 },
  },
  /** Passa por cima de quem fica no chão. Do pulo, só o duplo escapa por cima dela. */
  eagle: {
    width: 80,
    height: 82,
    altitude: 104,
    ownSpeed: 120,
    unlockAt: 20,
    leadTime: 0,
    hitbox: { offsetX: 14, offsetY: 6, width: 50, height: 40 },
  },
  /** Mais alta que o pulo simples: só passa com o pulo duplo. */
  stack3: {
    width: 64,
    height: 192,
    altitude: 0,
    ownSpeed: 0,
    unlockAt: 30,
    leadTime: 0.3,
    hitbox: { offsetX: 4, offsetY: 0, width: 56, height: 188 },
  },
} as const;

export const GEMS = {
  width: 30,
  height: 26,
  hitbox: { offsetX: 0, offsetY: 0, width: 30, height: 26 },
  /** Obstáculos que podem ter gemas em cima. */
  over: ['crate', 'spikes'],
  /** Chance de um desses obstáculos ter gemas. */
  chance: 0.5,
  /** Quando há gemas, chance de ser a dourada em vez do trio. */
  goldChance: 0.3,
  /** Segundos entre as gemas do trio e altura da base de cada uma: seguem o arco do pulo. */
  trio: { spacing: 0.12, altitudes: [130, 150, 130] },
  /** Fora do alcance do pulo simples e baixa o bastante para o pulo duplo perfeito não passar por cima. */
  goldAltitude: 265,
  kinds: { common: { points: 5 }, gold: { points: 25 } },
} as const;

export const DIFFICULTY = {
  initialSpeed: 480,
  maxSpeed: 1100,
  /** Ritmo da subida: neste tempo, a velocidade percorre 63% do caminho até o limite. */
  rampTime: 40,
  /** Segundos até o primeiro obstáculo chegar ao jogador. O gambá corre e chega um pouco antes. */
  firstArrival: 2.67,
  /** Folga para reagir entre pousar e pular de novo. */
  reactionTime: 0.35,
  /** Tempo extra máximo, sorteado, entre dois obstáculos. */
  maxExtraTime: 0.9,
} as const;

export const POINTS_PER_SECOND = 10;

/** Espera antes de aceitar o reinício, para um toque atrasado não pular a tela final. */
export const RESTART_DELAY = 0.5;

/** Contagem antes de voltar da pausa. */
export const RESUME_DELAY = 3;
