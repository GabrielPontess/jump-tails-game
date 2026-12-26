import '@fontsource/press-start-2p/latin-400.css';
import './style.css';
import { STEP } from './config';
import { Game, type GameEvent } from './core/game';
import { loadImages } from './engine/assets';
import { GameAudio } from './engine/audio';
import {
  canGoFullscreen,
  isFullscreen,
  onScreenChange,
  toggleFullscreen,
} from './engine/fullscreen';
import { listenInput } from './engine/input';
import { startLoop } from './engine/loop';
import { shareImage, toImageFile } from './engine/share';
import { loadBest, loadMuted, saveBest, saveMuted } from './engine/storage';
import { Renderer } from './render/renderer';
import { FONT } from './render/text';

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`Elemento #${id} não encontrado.`);
  return found;
}

const stage = element('stage', HTMLElement);
const canvas = element('game', HTMLCanvasElement);
const muteButton = element('mute', HTMLButtonElement);
const shareButton = element('share', HTMLButtonElement);
const fullscreenButton = element('fullscreen', HTMLButtonElement);
const status = element('status', HTMLElement);

async function main(): Promise<void> {
  // Se a fonte falhar, o canvas usa a monospace do sistema.
  const font = document.fonts.load(`16px ${FONT}`).catch(() => []);
  const [images] = await Promise.all([loadImages(), font]);

  const game = new Game({ best: loadBest() });
  const renderer = new Renderer(canvas, images);
  let muted = loadMuted();
  const audio = new GameAudio(muted);
  let time = 0;

  const showMuted = (): void => {
    muteButton.textContent = muted ? 'Som: desligado' : 'Som: ligado';
    muteButton.setAttribute('aria-pressed', String(muted));
  };
  const toggleMute = (): void => {
    muted = !muted;
    audio.setMuted(muted);
    saveMuted(muted);
    showMuted();
  };

  /** Cena do momento da batida, desenhada na derrota. */
  let resultCanvas: HTMLCanvasElement | undefined;
  /** Fica pronto antes do clique: o Safari pode barrar o menu que demora a abrir. */
  let resultFile: File | undefined;
  /** O botão aparece junto com o texto de fim e some na partida seguinte. */
  const updateShareButton = (): void => {
    if (shareButton.hidden && game.canRestart && resultCanvas) {
      resultFile = toImageFile(resultCanvas);
      shareButton.textContent = 'Compartilhar';
    }
    shareButton.hidden = !game.canRestart;
  };
  const shareResult = async (): Promise<void> => {
    if (!resultFile) return;
    const text = `Fiz ${game.score} pontos no Jump Tails. Consegue passar?`;
    const outcome = await shareImage(resultFile, text);
    if (outcome === 'saved') shareButton.textContent = 'Imagem salva';
  };

  const reactions: Record<GameEvent, () => void> = {
    started: () => {
      audio.playMusic();
      status.textContent = 'Partida iniciada.';
    },
    resumed: () => {
      audio.playMusic();
      status.textContent = 'Partida retomada.';
    },
    jumped: () => {
      audio.play('jump');
    },
    doubleJumped: () => {
      audio.play('jump', 1.25);
    },
    gemCollected: () => {
      audio.playMelody('gem');
    },
    goldCollected: () => {
      audio.playMelody('gold');
    },
    recordBeaten: () => {
      audio.play('record');
    },
    died: () => {
      audio.stopMusic();
      audio.play('death');
      saveBest(game.best);
      resultCanvas = renderer.drawResult(game, time);
      status.textContent = `Fim de jogo. ${game.score} pontos. Recorde: ${game.best}.`;
    },
  };
  const react = (events: GameEvent[]): void => {
    for (const event of events) reactions[event]();
    stage.dataset.phase = game.phase;
    updateShareButton();
  };

  const pause = (): void => {
    game.pause();
    audio.pauseMusic();
    // A pessoa pode fechar a aba sem voltar para a partida.
    saveBest(game.best);
    if (game.phase === 'paused') status.textContent = 'Jogo pausado.';
    react([]);
  };

  listenInput({
    press: () => {
      react(game.press());
    },
    toggleMute,
    gesture: () => {
      audio.unlock();
    },
    togglePause: () => {
      if (game.phase === 'paused') react(game.press());
      else pause();
    },
    blur: pause,
  });
  muteButton.addEventListener('click', (event) => {
    toggleMute();
    // Depois de um clique com o mouse, devolve o espaço para o pulo.
    if (event.detail > 0) muteButton.blur();
  });

  shareButton.addEventListener('click', (event) => {
    void shareResult();
    if (event.detail > 0) shareButton.blur();
  });

  fullscreenButton.hidden = !canGoFullscreen();
  fullscreenButton.addEventListener('click', () => {
    // Se o navegador recusar, o jogo segue como estava.
    toggleFullscreen().catch(() => undefined);
    fullscreenButton.blur();
  });
  onScreenChange(() => {
    fullscreenButton.textContent = isFullscreen() ? 'Sair da tela cheia' : 'Tela cheia';
    pause();
  });

  showMuted();
  react([]);
  startLoop(
    STEP,
    () => {
      if (game.phase !== 'paused' && game.phase !== 'resuming') time += STEP;
      react(game.update(STEP));
    },
    (lag) => {
      renderer.draw(game, time, lag);
    },
  );
}

main().catch((error: unknown) => {
  console.error(error);
  status.classList.remove('visually-hidden');
  status.textContent = 'Não foi possível carregar o jogo. Recarregue a página.';
});
