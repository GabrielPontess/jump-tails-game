import { OBSTACLES, PLAYER, WORLD } from '../config';
import type { Game } from '../core/game';
import type { Images } from '../engine/assets';
import { Sprite } from './sprite';

export const FONT = '"Press Start 2P"';

const GROUND_Y = WORLD.height - WORLD.groundHeight;
const GRASS_HEIGHT = 50;
const TILE_OVERLAP = 3;
const CLOUDS_HEIGHT = 360;
const CLOUDS_SPEED = 20;

/** Desenha o estado do jogo. Só lê, nunca altera. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly run: Sprite;
  private readonly jump: Sprite;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly images: Images,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Este navegador não oferece Canvas 2D.');
    this.ctx = ctx;
    this.run = new Sprite(images.run, 10, 0.06);
    this.jump = new Sprite(images.jump, 10, 0.04);

    new ResizeObserver(() => {
      this.resize();
    }).observe(canvas);
    this.resize();
  }

  /** `time` é o relógio das animações, em segundos. */
  draw(game: Game, time: number): void {
    this.drawScenery(game.distance, time);
    this.drawObstacles(game);
    this.drawPlayer(game, time);
    this.drawScore(game);
    this.drawMessage(game);
  }

  /** Usa a resolução real da tela, para o desenho não ficar borrado. */
  private resize(): void {
    const scale = (this.canvas.clientWidth * window.devicePixelRatio) / WORLD.width;
    this.canvas.width = Math.round(WORLD.width * scale);
    this.canvas.height = Math.round(WORLD.height * scale);
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.ctx.imageSmoothingQuality = 'high';
  }

  private drawScenery(distance: number, time: number): void {
    const { background, clouds, grass } = this.images;
    const width = (background.naturalWidth / background.naturalHeight) * WORLD.height;
    this.ctx.drawImage(background, 0, 0, width, WORLD.height);
    this.drawTiled(clouds, time * CLOUDS_SPEED, 0, CLOUDS_HEIGHT);
    this.drawTiled(grass, distance, WORLD.height - GRASS_HEIGHT, GRASS_HEIGHT);
  }

  private drawTiled(image: HTMLImageElement, offset: number, y: number, height: number): void {
    // A segunda cópia cobre a borda transparente da primeira, senão a emenda aparece.
    const period = WORLD.width - TILE_OVERLAP;
    const x = -(offset % period) - TILE_OVERLAP;
    for (const tileX of [x, x + period, x + 2 * period]) {
      if (tileX < WORLD.width) this.ctx.drawImage(image, tileX, y, WORLD.width, height);
    }
  }

  private drawObstacles(game: Game): void {
    for (const { kind, x } of game.obstacles) {
      const { width, height } = OBSTACLES[kind];
      this.ctx.drawImage(this.images[kind], x, GROUND_Y - height, width, height);
    }
  }

  private drawPlayer(game: Game, time: number): void {
    const { x, width, height } = PLAYER;
    const y = GROUND_Y - height - game.player.altitude;
    if (game.phase === 'gameOver') {
      const { death } = this.images;
      const deathHeight = (death.naturalHeight / death.naturalWidth) * width;
      this.ctx.drawImage(death, x, y + height - deathHeight, width, deathHeight);
    } else {
      const sprite = game.player.onGround ? this.run : this.jump;
      sprite.draw(this.ctx, time, x, y, width, height);
    }
  }

  private drawScore(game: Game): void {
    this.text(`Pontos ${pad(game.score)}`, 16, 32, 14, 'left');
    this.text(`Recorde ${pad(game.best)}`, 16, 56, 10, 'left');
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
      return ['Jump Tails!', 'Espaço ou toque para começar'];
    case 'paused':
      return ['Pausado', 'Espaço ou toque para continuar'];
    case 'gameOver':
      // Espera a animação de derrota aparecer antes de cobrir a tela.
      if (!game.canRestart) return undefined;
      return [
        'Fim de jogo',
        `${game.score} pontos`,
        game.isNewBest ? 'Novo recorde!' : `Recorde: ${game.best}`,
        'Espaço ou toque para tentar de novo',
      ];
    case 'playing':
      return undefined;
  }
}
