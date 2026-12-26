/** `localStorage` lança erro quando o navegador bloqueia dados do site. O jogo segue sem salvar. */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento, o valor vale só para esta visita.
  }
}

const BEST_KEY = 'jump-tails:best';
const MUTED_KEY = 'jump-tails:muted';

export function loadBest(): number {
  const best = Number(read(BEST_KEY));
  return Number.isSafeInteger(best) && best > 0 ? best : 0;
}

/** Nunca troca por um menor: outra aba pode ter salvado um recorde maior. */
export function saveBest(best: number): void {
  if (best > loadBest()) write(BEST_KEY, String(best));
}

export function loadMuted(): boolean {
  return read(MUTED_KEY) === 'true';
}

export function saveMuted(muted: boolean): void {
  write(MUTED_KEY, String(muted));
}
