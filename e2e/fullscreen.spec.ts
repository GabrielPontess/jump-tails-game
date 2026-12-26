import { expect, test, type Page } from '@playwright/test';

const stage = (page: Page) => page.locator('#stage');
const button = (page: Page) => page.locator('#fullscreen');

async function open(page: Page): Promise<void> {
  await page.goto('./');
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready');
}

/** Deita o celular. */
async function rotate(page: Page): Promise<void> {
  const size = page.viewportSize();
  if (size) await page.setViewportSize({ width: size.height, height: size.width });
}

test('no computador, não há botão de tela cheia', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Só vale no computador.');
  await open(page);
  await expect(button(page)).toBeHidden();
});

test.describe('no celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'Só vale no celular.');

  test('o botão entra na tela cheia, deita o jogo e sai', async ({ page }) => {
    await page.addInitScript(() => {
      const locks: string[] = [];
      Object.assign(window, { locks });
      Object.assign(ScreenOrientation.prototype, {
        lock: (orientation: string) => {
          locks.push(orientation);
          return Promise.reject(new DOMException('', 'NotSupportedError'));
        },
      });
    });
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    const isFull = () => page.evaluate(() => document.fullscreenElement !== null);

    await open(page);
    await expect(button(page)).toHaveText('Tela cheia');
    await button(page).tap();
    await expect(button(page)).toHaveText('Sair da tela cheia');
    expect(await isFull()).toBe(true);
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { locks: string[] }).locks))
      .toEqual(['landscape']);
    await expect(stage(page)).toHaveAttribute('data-phase', 'ready');

    await button(page).tap();
    await expect(button(page)).toHaveText('Tela cheia');
    expect(await isFull()).toBe(false);
    expect(problems).toEqual([]);
  });

  test('sem suporte a tela cheia, como no iPhone, o botão não aparece', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => undefined });
    });
    await open(page);
    await expect(button(page)).toBeHidden();
  });

  test('deitar no meio da partida pausa e preenche a tela', async ({ page }) => {
    await open(page);
    await page.locator('#game').tap();
    await expect(stage(page)).toHaveAttribute('data-phase', 'playing');
    await expect(button(page)).toBeHidden();
    await rotate(page);
    await expect(stage(page)).toHaveAttribute('data-phase', 'paused');

    const size = page.viewportSize();
    await expect
      .poll(async () => {
        const box = await page.locator('#game').boundingBox();
        return box && [Math.round(box.width), Math.round(box.height)];
      })
      .toEqual([size?.width, size?.height]);
    // Os pixels da arte continuam quadrados.
    const stretch = await page.evaluate(() => {
      const game = document.querySelector<HTMLCanvasElement>('#game');
      if (!game) return NaN;
      return game.width / game.height / (game.clientWidth / game.clientHeight);
    });
    expect(Math.abs(stretch - 1)).toBeLessThan(0.01);

    await page.locator('#game').tap();
    await expect(stage(page)).toHaveAttribute('data-phase', 'playing', { timeout: 10_000 });
  });
});
