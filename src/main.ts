import '@fontsource/press-start-2p/latin-400.css';
import './style.css';
import { STEP } from './config';
import { Game, type GameEvent } from './core/game';
import { loadImages } from './engine/assets';
import { GameAudio } from './engine/audio';
import { listenInput } from './engine/input';
import { startLoop } from './engine/loop';
import { loadBest, loadMuted, saveBest, saveMuted } from './engine/storage';
import { FONT, Renderer } from './render/renderer';

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`Elemento #${id} não encontrado.`);
  return found;
}

const stage = element('stage', HTMLElement);
const canvas = element('game', HTMLCanvasElement);
const muteButton = element('mute', HTMLButtonElement);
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

  const reactions: Record<GameEvent, () => void> = {
    started: () => {
      audio.playMusic();
      status.textContent = 'Partida iniciada.';
    },
    resumed: () => {
      audio.playMusic();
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
      status.textContent = `Fim de jogo. ${game.score} pontos. Recorde: ${game.best}.`;
    },
  };
  const react = (events: GameEvent[]): void => {
    for (const event of events) reactions[event]();
    stage.dataset.phase = game.phase;
  };

  listenInput({
    press: () => {
      react(game.press());
    },
    toggleMute,
    gesture: () => {
      audio.unlock();
    },
    blur: () => {
      game.pause();
      audio.pauseMusic();
      react([]);
    },
  });
  muteButton.addEventListener('click', (event) => {
    toggleMute();
    // Depois de um clique com o mouse, devolve o espaço para o pulo.
    if (event.detail > 0) muteButton.blur();
  });

  showMuted();
  react([]);
  startLoop(
    STEP,
    () => {
      if (game.phase !== 'paused') time += STEP;
      react(game.update(STEP));
    },
    () => {
      renderer.draw(game, time);
    },
  );
}

main().catch((error: unknown) => {
  console.error(error);
  status.classList.remove('visually-hidden');
  status.textContent = 'Não foi possível carregar o jogo. Recarregue a página.';
});
