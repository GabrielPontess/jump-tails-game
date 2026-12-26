interface InputHandlers {
  press: () => void;
  toggleMute: () => void;
  togglePause: () => void;
  /** Gesto que libera o áudio. No toque, o navegador só aceita ao soltar o dedo. */
  gesture: () => void;
  blur: () => void;
}

function isButton(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('button') !== null;
}

export function listenInput(handlers: InputHandlers): void {
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.code === 'KeyM' && !event.repeat) {
      handlers.gesture();
      handlers.toggleMute();
    } else if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) {
      handlers.gesture();
      handlers.togglePause();
    } else if (event.code === 'ArrowUp' || (event.code === 'Space' && !isButton(event.target))) {
      event.preventDefault(); // Evita rolar a página.
      if (event.repeat) return;
      handlers.gesture();
      handlers.press();
    }
  });

  window.addEventListener('pointerdown', (event) => {
    if (event.isPrimary && event.button === 0 && !isButton(event.target)) handlers.press();
  });
  window.addEventListener('pointerup', handlers.gesture);

  window.addEventListener('blur', handlers.blur);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) handlers.blur();
  });
}
