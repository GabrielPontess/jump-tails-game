import { ART_SCALE, DIFFICULTY, GAME_URL, OBSTACLES, PLAYER, STEP, WORLD } from '../config';
import type { Game } from '../core/game';
import type { GemKind } from '../core/gems';
import type { Images } from '../engine/assets';
import { isTouchDevice } from '../engine/device';
import { Sprite } from './sprite';
import { drawText, gemsLabel, wrapText } from './text';

// Medidas da cena, em pixels de arte.
const SCENE_HEIGHT = WORLD.height / ART_SCALE;
const GROUND_Y = SCENE_HEIGHT - WORLD.groundHeight / ART_SCALE;
const FOREST_Y = 128;
const TREE_SPACING = 520;

/** Velocidade de cada camada em relação ao chão. As mais distantes andam menos. */
const PARALLAX = { sky: 0.03, forest: 0.2 } as const;

/** Ampliação da imagem do resultado: 1600x1200. */
const RESULT_ZOOM = 2;

/**
 * Altura do jogo, em pixels de CSS, em que o texto tem o tamanho normal. Abaixo dela, ele
 * aumenta em relação à cena para continuar legível.
 */
const FULL_TEXT_HEIGHT = 450;
const MAX_TEXT_SCALE = 1.6;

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
  private textScale = 1;
  /** Quanto do mundo aparece na largura da tela. */
  private viewWidth: number = WORLD.width;
  /** Margem esquerda do placar. */
  private hudLeft = 16;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly images: Images,
  ) {
    this.ctx = context2d(canvas);
    const sceneCanvas = document.createElement('canvas');
    sceneCanvas.height = SCENE_HEIGHT;
    this.scene = context2d(sceneCanvas);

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

  /**
   * `time` é o relógio das animações, em segundos. `lag` é há quanto tempo, antes do último
   * passo da simulação, este quadro acontece.
   */
  draw(game: Game, time: number, lag: number): void {
    this.drawScene(game, time, game.phase === 'playing' ? lag : 0);
    // O ícone faz parte da cena para ter os pixels do mesmo tamanho.
    if (game.gemCount > 0) {
      this.gems.common.drawFrame(
        this.scene,
        0,
        toArt(this.hudLeft),
        toArt(this.scoreLayout().gemsTop),
      );
    }
    this.ctx.drawImage(this.scene.canvas, 0, 0, this.viewWidth, WORLD.height);
    this.drawScore(game);
    this.drawMessage(game);
  }

  /** Imagem para compartilhar, com a cena atual ao fundo. */
  drawResult(game: Game, time: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = WORLD.width * RESULT_ZOOM;
    canvas.height = WORLD.height * RESULT_ZOOM;
    const ctx = context2d(canvas);
    ctx.scale(RESULT_ZOOM, RESULT_ZOOM);
    ctx.imageSmoothingEnabled = false;

    this.drawScene(game, time);
    // Em tela larga, a imagem fica com o começo da cena, onde Tails está.
    ctx.drawImage(this.scene.canvas, 0, 0, this.viewWidth, WORLD.height);
    shade(ctx, WORLD.width);

    const center = WORLD.width / 2;
    drawText(ctx, 'Jump Tails!', center, 130, 28, 'center');
    drawText(ctx, `${game.score} pontos`, center, 250, 48, 'center');
    if (game.gemCount > 0) this.drawResultGems(ctx, gemsLabel(game.gemCount), center, 320);
    if (game.isNewBest) drawText(ctx, 'Novo recorde!', center, 380, 20, 'center');
    drawText(ctx, GAME_URL.replace(/^https:\/\/|\/$/g, ''), center, 575, 14, 'center');
    return canvas;
  }

  /** Ícone e quantidade de gemas, centralizados juntos em `centerX`. */
  private drawResultGems(
    ctx: CanvasRenderingContext2D,
    label: string,
    centerX: number,
    y: number,
  ): void {
    const gem = this.gems.common;
    const iconSpace = gem.width * ART_SCALE + 14;
    drawText(ctx, label, centerX + iconSpace / 2, y, 20, 'center');
    const left = centerX - (ctx.measureText(label).width + iconSpace) / 2;
    ctx.save();
    ctx.translate(left, y - 24);
    ctx.scale(ART_SCALE, ART_SCALE);
    gem.drawFrame(ctx, 0, 0, 0);
    ctx.restore();
  }

  private drawScene(game: Game, time: number, lag = 0): void {
    this.drawScenery(Math.max(0, game.distance - game.speed * lag));
    this.drawObstacles(game, time, lag);
    this.drawGems(game, time, lag);
    this.drawPlayer(game, time, lag);
  }

  /**
   * Ajusta a cena ao formato da tela, mostrando mais mundo nas mais largas, e a amplia por
   * um número inteiro que cubra a tela, para não deformar os pixels.
   */
  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    const worldWidth = (WORLD.height * clientWidth) / clientHeight;
    const sceneWidth = toArt(Math.min(WORLD.maxWidth, Math.max(WORLD.width, worldWidth)));
    this.viewWidth = sceneWidth * ART_SCALE;
    // Mudar o tamanho apaga as configurações do canvas.
    this.scene.canvas.width = sceneWidth;
    this.scene.imageSmoothingEnabled = false;

    const zoom = Math.max(1, Math.ceil((clientWidth * window.devicePixelRatio) / sceneWidth));
    this.canvas.width = sceneWidth * zoom;
    this.canvas.height = SCENE_HEIGHT * zoom;
    this.textScale = Math.min(MAX_TEXT_SCALE, Math.max(1, FULL_TEXT_HEIGHT / clientHeight));
    this.ctx.scale(zoom / ART_SCALE, zoom / ART_SCALE);
    this.ctx.imageSmoothingEnabled = false;

    // O quanto o recorte da câmera entra no jogo, em pixels do mundo.
    const safeLeft = parseFloat(getComputedStyle(this.canvas).getPropertyValue('--safe-left')) || 0;
    const covered = Math.max(0, safeLeft - this.canvas.getBoundingClientRect().left);
    this.hudLeft = 16 + ART_SCALE * toArt((covered * WORLD.height) / clientHeight);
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
    for (let x = -(toArt(offset) % spacing); x < this.scene.canvas.width; x += spacing) {
      this.scene.drawImage(image, x, y);
    }
  }

  private drawObstacles(game: Game, time: number, lag: number): void {
    for (const { kind, x } of game.obstacles) {
      const left = toArt(x + (game.speed + OBSTACLES[kind].ownSpeed) * lag);
      const top = GROUND_Y - toArt(OBSTACLES[kind].altitude + OBSTACLES[kind].height);
      if (kind === 'opossum') this.opossum.draw(this.scene, time, left, top);
      else if (kind === 'eagle') this.eagle.draw(this.scene, time, left, top);
      else if (kind === 'spikes') this.scene.drawImage(this.images.spikes, left, top);
      else this.drawCrates(left, top);
    }
  }

  private drawGems(game: Game, time: number, lag: number): void {
    for (const { kind, x, altitude } of game.gems) {
      const sprite = this.gems[kind];
      const left = toArt(x + game.speed * lag);
      sprite.draw(this.scene, time, left, GROUND_Y - toArt(altitude) - sprite.height);
    }
  }

  /** Empilha caixas de `top` até o chão. */
  private drawCrates(left: number, top: number): void {
    const { crate } = this.images;
    for (let y = top; y < GROUND_Y; y += crate.naturalHeight) this.scene.drawImage(crate, left, y);
  }

  private drawPlayer(game: Game, time: number, lag: number): void {
    const { altitude, previousAltitude } = game.player;
    const drawnAltitude = altitude + ((previousAltitude - altitude) * lag) / STEP;
    const x = toArt(PLAYER.x);
    const y = GROUND_Y - toArt(PLAYER.height + drawnAltitude);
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

  /** Alturas do placar. Tudo desce junto quando o texto aumenta. */
  private scoreLayout() {
    const scoreY = 18 + 14 * this.textScale;
    const bestY = scoreY + 14 + 10 * this.textScale;
    return { scoreY, bestY, gemsTop: bestY + 12 };
  }

  private drawScore(game: Game): void {
    const { ctx, textScale } = this;
    const { scoreY, bestY, gemsTop } = this.scoreLayout();
    drawText(ctx, `Pontos ${pad(game.score)}`, this.hudLeft, scoreY, 14 * textScale, 'left');
    drawText(ctx, `Recorde ${pad(game.best)}`, this.hudLeft, bestY, 10 * textScale, 'left');
    if (game.gemCount > 0) {
      const middle = gemsTop + 13 + 6 * textScale;
      drawText(ctx, String(game.gemCount), this.hudLeft + 38, middle, 12 * textScale, 'left');
    }
  }

  private drawMessage(game: Game): void {
    const { ctx, textScale, viewWidth } = this;
    const center = viewWidth / 2;
    if (game.phase === 'resuming') {
      // Sem escurecer, para a pessoa se localizar antes de voltar.
      drawText(ctx, String(Math.ceil(game.countdown)), center, 300, 72, 'center');
      return;
    }
    const message = messageFor(game);
    if (!message) return;
    shade(ctx, viewWidth);
    const [title, ...lines] = message;
    // Com letras maiores, o bloco começa mais acima para não encostar no botão do fim.
    const titleY = 250 - (textScale - 1) * 100;
    const size = 14 * textScale;
    // Na fonte do jogo, cada letra ocupa um quadrado do tamanho dela.
    const maxChars = Math.floor((viewWidth - 40) / size);
    drawText(ctx, title, center, titleY, 36 * textScale, 'center');
    lines
      .flatMap((line) => wrapText(line, maxChars))
      .forEach((line, i) => {
        const y = titleY + 24 + 36 * textScale + i * (24 + 12 * textScale);
        drawText(ctx, line, center, y, size, 'center');
      });
  }
}

/** Escurece a cena para destacar o texto. */
function shade(ctx: CanvasRenderingContext2D, width: number): void {
  ctx.fillStyle = 'rgb(0 0 0 / 50%)';
  ctx.fillRect(0, 0, width, WORLD.height);
}

function pad(points: number): string {
  return String(points).padStart(4, '0');
}

function messageFor(game: Game): [string, ...string[]] | undefined {
  const press = isTouchDevice() ? 'Toque' : 'Espaço ou toque';
  switch (game.phase) {
    case 'ready':
      return [
        'Jump Tails!',
        `${press} para começar`,
        isTouchDevice()
          ? 'No ar, toque de novo: pulo duplo'
          : 'Aperte de novo no ar para o pulo duplo',
      ];
    case 'paused':
      return ['Pausado', `${press} para continuar`];
    case 'gameOver':
      // Espera a animação de derrota aparecer antes de cobrir a tela.
      if (!game.canRestart) return undefined;
      return [
        'Fim de jogo',
        `${game.score} pontos`,
        gemsLabel(game.gemCount),
        game.isNewBest ? 'Novo recorde!' : `Recorde: ${game.best}`,
        `${press} para tentar de novo`,
      ];
    case 'playing':
    case 'resuming':
      return undefined;
  }
}
