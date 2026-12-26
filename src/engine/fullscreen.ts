import { isTouchDevice } from './device';

/** O iPhone não oferece tela cheia para páginas. Lá, o jogo preenche a tela ao deitar. */
export function canGoFullscreen(): boolean {
  return isTouchDevice() && document.fullscreenEnabled;
}

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null;
}

/** Entra na tela cheia e deita o jogo, ou sai dela. */
export async function toggleFullscreen(): Promise<void> {
  if (isFullscreen()) {
    await document.exitFullscreen();
    return;
  }
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  try {
    await screen.orientation.lock('landscape');
  } catch {
    // Nem todo navegador deita o jogo sozinho. Aí a pessoa gira o aparelho.
  }
}

/** Avisa ao entrar e sair da tela cheia e ao girar o aparelho. */
export function onScreenChange(listener: () => void): void {
  document.addEventListener('fullscreenchange', listener);
  matchMedia('(orientation: landscape)').addEventListener('change', listener);
}
