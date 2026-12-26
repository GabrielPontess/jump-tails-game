import { GAME_URL } from '../config';
import { isTouchDevice } from './device';

const FILE_NAME = 'jump-tails.png';

export type ShareOutcome = 'shared' | 'dismissed' | 'saved';

/**
 * Gera o PNG na hora. O `toBlob` espera o navegador ter folga e, com o jogo desenhando
 * sem parar, pode levar segundos em um aparelho lento.
 */
export function toImageFile(canvas: HTMLCanvasElement): File {
  const base64 = canvas.toDataURL('image/png').split(',')[1] ?? '';
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return new File([bytes], FILE_NAME, { type: 'image/png' });
}

/** Abre o menu de compartilhar do celular. Sem ele, baixa a imagem. */
export async function shareImage(file: File, text: string): Promise<ShareOutcome> {
  const data: ShareData = { files: [file], text, url: GAME_URL };
  if (hasShareMenu(data)) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (error) {
      // AbortError: a pessoa cancelou. InvalidStateError: o menu já está aberto.
      const name = error instanceof DOMException ? error.name : '';
      if (name === 'AbortError' || name === 'InvalidStateError') return 'dismissed';
    }
  }
  download(file);
  return 'saved';
}

/** No computador, baixar a imagem é mais direto do que o menu do sistema. */
function hasShareMenu(data: ShareData): boolean {
  // Navegadores antigos não têm `canShare`, embora o tipo diga que sim.
  const { canShare } = navigator as Partial<Navigator>;
  return isTouchDevice() && Boolean(canShare?.call(navigator, data));
}

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // O download começa depois do clique, então o endereço precisa durar um pouco mais.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
