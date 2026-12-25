import { ART_SCALE, DIFFICULTY, OBSTACLES, PLAYER, WORLD } from '../config';
import type { Game } from '../core/game';
import type { GemKind } from '../core/gems';
import type { Images } from '../engine/assets';
import { Sprite } from './sprite';

export const FONT = '"Press Start 2P"';

// Medidas da cena, em pixels de arte.
const SCENE = { width: WORLD.width / ART_SCALE, height: WORLD.height / ART_SCALE } as const;
const GROUND_Y = SCENE.height - WORLD.groundHeight / ART_SCALE;
const FOREST_Y = 128;
const TREE_SPACING = 520;

/** Velocidade de cada camada em relação ao chão. As mais distantes andam menos. */
const PARALLAX = { sky: 0.03, forest: 0.2 } as const;

/** Quadro do pulo em que Tails olha para a frente. */
const FRONT_FRAME = 2;
const DEATH_TURNS_PER_SECOND = 1.2;

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador não oferece Canvas 2D.');
  return ctx;
}

/** Converte uma medida do mundo em pixels de arte, sempre inteiros. */
function toArt(value: number): number {
  return Math.round(value / ART_SCALE);
}

/**
 * Desenha o estado do jogo. Só lê, nunca altera.
 *
 * A cena é montada no tamanho original da arte e ampliada de uma vez, então todos os
 * pixels ficam do mesmo tamanho. O texto vai por cima, na resolução da tela.
 */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scene: CanvasRenderingContext2D;
  private readonly run: Sprite;
  private readonly jump: Sprite;
  private readonly opossum: Sprite;
  private readonly eagle: Sprite;
  private readonly gems: Record<GemKind, Sprite>;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly images: Images,
  ) {
    this.ctx = context2d(canvas);
    const sceneCanvas = document.createElement('canvas');
    sceneCanvas.width = SCENE.width;
    sceneCanvas.height = SCENE.height;
    this.scene = context2d(sceneCanvas);
    this.scene.imageSmoothingEnabled = false;

    this.run = new Sprite(images.run, 10, 0.06);
    this.jump = new Sprite(images.jump, 10, 0.04);
    this.opossum = new Sprite(images.opossum, 6, 0.08);
    this.eagle = new Sprite(images.eagle, 4, 0.1);
    this.gems = {
      common: new Sprite(images.gem, 5, 0.1),
      gold: new Sprite(images.gemGold, 5, 0.1),
    };

    new ResizeObserver(() => {
      this.resize();
    }).observe(canvas);
    this.resize();
  }

  /** `time` é o relógio das animações, em segundos. */
  draw(game: Game, time: number): void {
    this.drawScenery(game.distance);
    this.drawObstacles(game, time);
    this.drawGems(game, time);
    this.drawPlayer(game, time);
    // O ícone faz parte da cena para ter os pixels do mesmo tamanho.
    if (game.gemCount > 0) this.gems.common.drawFrame(this.scene, 0, 8, 34);
    this.ctx.drawImage(this.scene.canvas, 0, 0, WORLD.width, WORLD.height);
    this.drawScore(game);
    this.drawMessage(game);
  }

  /** Amplia a cena por um número inteiro que cubra a tela, para não deformar os pixels. */
  private resize(): void {
    const needed = (this.canvas.clientWidth * window.devicePixelRatio) / SCENE.width;
    const zoom = Math.max(1, Math.ceil(needed));
    this.canvas.width = SCENE.width * zoom;
    this.canvas.height = SCENE.height * zoom;
    this.ctx.scale(zoom / ART_SCALE, zoom / ART_SCALE);
    this.ctx.imageSmoothingEnabled = false;
  }

  private drawScenery(distance: number): void {
    const { sky, forest, tree, ground } = this.images;
    this.drawTiled(sky, distance * PARALLAX.sky, 0);
    this.drawTiled(forest, distance * PARALLAX.forest, FOREST_Y);
    this.drawTiled(tree, distance, GROUND_Y - tree.naturalHeight + 1, TREE_SPACING);
    this.drawTiled(ground, distance, GROUND_Y);
  }

  /** Repete a imagem na horizontal, a cada `spacing` pixels de arte. */
  private drawTiled(
    image: HTMLImageElement,
    offset: number,
    y: number,
    spacing = image.naturalWidth,
  ): void {
    for (let x = -(toArt(offset) % spacing); x < SCENE.width; x += spacing) {
      this.scene.drawImage(image, x, y);
    }
  }

  private drawObstacles(game: Game, time: number): void {
    for (const { kind, x } of game.obstacles) {
      const left = toArt(x);
      const top = GROUND_Y - toArt(OBSTACLES[kind].altitude + OBSTACLES[kind].height);
      if (kind === 'opossum') this.opossum.draw(this.scene, time, left, top);
      else if (kind === 'eagle') this.eagle.draw(this.scene, time, left, top);
      else if (kind === 'spikes') this.scene.drawImage(this.images.spikes, left, top);
      else this.drawCrates(left, top);
    }
  }

  private drawGems(game: Game, time: number): void {
    for (const { kind, x, altitude } of game.gems) {
      const sprite = this.gems[kind];
      sprite.draw(this.scene, time, toArt(x), GROUND_Y - toArt(altitude) - sprite.height);
    }
  }

  /** Empilha caixas de `top` até o chão. */
  private drawCrates(left: number, top: number): void {
    const { crate } = this.images;
    for (let y = top; y < GROUND_Y; y += crate.naturalHeight) this.scene.drawImage(crate, left, y);
  }

  private drawPlayer(game: Game, time: number): void {
    const x = toArt(PLAYER.x);
    const y = GROUND_Y - toArt(PLAYER.height + game.player.altitude);
    if (game.phase === 'gameOver') this.drawFall(x, y, game.sinceGameOver);
    else if (!game.player.onGround) this.jump.draw(this.scene, time, x, y);
    else {
      // Os passos seguem a distância, então Tails corre mais rápido junto com o jogo.
      const runTime = game.phase === 'ready' ? time : game.distance / DIFFICULTY.initialSpeed;
      this.run.draw(this.scene, runTime, x, y);
    }
  }

  private drawFall(x: number, y: number, elapsed: number): void {
    const { scene, jump } = this;
    const centerX = jump.width / 2;
    const centerY = jump.height / 2;
    scene.save();
    scene.translate(x + centerX, y + centerY);
    scene.rotate(-elapsed * DEATH_TURNS_PER_SECOND * 2 * Math.PI);
    jump.drawFrame(scene, FRONT_FRAME, -centerX, -centerY);
    scene.restore();
  }

  private drawScore(game: Game): void {
    this.text(`Pontos ${pad(game.score)}`, 16, 32, 14, 'left');
    this.text(`Recorde ${pad(game.best)}`, 16, 56, 10, 'left');
    if (game.gemCount > 0) this.text(String(game.gemCount), 54, 87, 12, 'left');
  }

  private drawMessage(game: Game): void {
    const message = messageFor(game);
    if (!message) return;
    this.ctx.fillStyle = 'rgb(0 0 0 / 50%)';
    this.ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    const [title, ...lines] = message;
    this.text(title, WORLD.width / 2, 250, 36, 'center');
    lines.forEach((line, i) => {
      this.text(line, WORLD.width / 2, 310 + i * 36, 14, 'center');
    });
  }

  private text(value: string, x: number, y: number, size: number, align: CanvasTextAlign): void {
    const { ctx } = this;
    ctx.font = `${size}px ${FONT}, monospace`;
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(4, size / 4);
    ctx.strokeStyle = '#1d1a2e';
    ctx.fillStyle = '#fff';
    ctx.strokeText(value, x, y);
    ctx.fillText(value, x, y);
  }
}

function pad(points: number): string {
  return String(points).padStart(4, '0');
}

function messageFor(game: Game): [string, ...string[]] | undefined {
  switch (game.phase) {
    case 'ready':
      return [
        'Jump Tails!',
        'Espaço ou toque para começar',
        'Aperte de novo no ar para o pulo duplo',
      ];
    case 'paused':
      return ['Pausado', 'Espaço ou toque para continuar'];
    case 'gameOver':
      // Espera a animação de derrota aparecer antes de cobrir a tela.
      if (!game.canRestart) return undefined;
      return [
        'Fim de jogo',
        `${game.score} pontos`,
        `${game.gemCount} ${game.gemCount === 1 ? 'gema' : 'gemas'}`,
        game.isNewBest ? 'Novo recorde!' : `Recorde: ${game.best}`,
        'Espaço ou toque para tentar de novo',
      ];
    case 'playing':
      return undefined;
  }
}
