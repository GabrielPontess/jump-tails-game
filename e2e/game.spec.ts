import { expect, test, type Page } from '@playwright/test';

const stage = (page: Page) => page.locator('#stage');

async function press(page: Page, isMobile: boolean): Promise<void> {
  if (isMobile) await page.locator('#game').tap();
  else await page.keyboard.press('Space');
}

/**
 * Guarda as fases por que o jogo passou. Uma partida sem pulos dura cerca de 1 s, então
 * consultar só a fase atual falha quando a máquina está lenta.
 */
async function recordPhases(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const phases: string[] = [];
    Object.assign(window, { phases });
    new MutationObserver(() => {
      const phase = document.getElementById('stage')?.dataset.phase;
      if (phase && phase !== phases.at(-1)) phases.push(phase);
    }).observe(document, { subtree: true, attributeFilter: ['data-phase'] });
  });
  return () => page.evaluate(() => (window as unknown as { phases: string[] }).phases);
}

test('joga uma partida completa, reinicia e guarda o recorde', async ({ page, isMobile }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });

  const phases = await recordPhases(page);
  await page.goto('./');
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready');

  await press(page, isMobile);
  // Sem pular, o primeiro obstáculo encerra a partida.
  await expect(stage(page)).toHaveAttribute('data-phase', 'gameOver');
  await expect(page.locator('#status')).toHaveText(/^Fim de jogo\. \d+ pontos\. Recorde: \d+\.$/);

  // O reinício só vale depois de uma espera curta, então insiste até ele acontecer.
  await expect(async () => {
    await press(page, isMobile);
    expect((await phases()).slice(0, 4)).toEqual(['ready', 'playing', 'gameOver', 'playing']);
  }).toPass();

  const best = await page.evaluate(() => Number(localStorage.getItem('jump-tails:best')));
  expect(best).toBeGreaterThan(0);
  expect(problems).toEqual([]);
});

test('pausa ao perder o foco ou com P e Esc, e conta antes de voltar', async ({ page }) => {
  await page.goto('./');
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready');

  // Tudo em uma chamada só: nenhum quadro do jogo roda entre um evento e outro.
  const phases = await page.evaluate(() => {
    const phaseAfter = (event: Event) => {
      window.dispatchEvent(event);
      return document.getElementById('stage')?.dataset.phase;
    };
    const key = (code: string) => new KeyboardEvent('keydown', { code });
    return [
      phaseAfter(key('Space')),
      phaseAfter(new Event('blur')),
      phaseAfter(key('Space')),
      phaseAfter(new Event('blur')),
      phaseAfter(key('KeyP')),
      phaseAfter(key('Escape')),
      phaseAfter(key('Escape')),
    ];
  });
  expect(phases).toEqual([
    'playing',
    'paused',
    'resuming',
    'paused',
    'resuming',
    'paused',
    'resuming',
  ]);
  await expect(stage(page)).toHaveAttribute('data-phase', 'playing', { timeout: 10_000 });
});

test('salva o recorde ao sair no meio da partida e nunca grava um menor', async ({ page }) => {
  const best = () => page.evaluate(() => Number(localStorage.getItem('jump-tails:best')));
  await page.goto('./');
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready');
  await page.keyboard.press('Space');
  await page.waitForTimeout(700);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(stage(page)).toHaveAttribute('data-phase', 'paused');
  expect(await best()).toBeGreaterThan(0);

  // Como se outra aba tivesse batido um recorde maior.
  await page.evaluate(() => {
    localStorage.setItem('jump-tails:best', '9999');
  });
  await page.keyboard.press('Space');
  await expect(stage(page)).toHaveAttribute('data-phase', 'gameOver', { timeout: 15_000 });
  expect(await best()).toBe(9999);
});

test('com o som desligado, a trilha só é baixada ao religar', async ({ page }) => {
  let downloads = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('soundtrack.mp3')) downloads++;
  });
  await page.addInitScript(() => {
    localStorage.setItem('jump-tails:muted', 'true');
  });
  await page.goto('./');
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready');
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  expect(downloads).toBe(0);
  await page.keyboard.press('KeyM');
  await expect.poll(() => downloads).toBeGreaterThan(0);
});

test('o botão de som não faz pular e a escolha fica salva', async ({ page }) => {
  await page.goto('./');
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready');
  await page.getByRole('button', { name: 'Som: ligado' }).click();
  await expect(stage(page)).toHaveAttribute('data-phase', 'ready');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Som: desligado' })).toBeVisible();
});

test('o jogo cabe na tela', async ({ page }) => {
  await page.goto('./');
  const fits = await page.evaluate(
    () =>
      document.documentElement.scrollWidth <= window.innerWidth &&
      document.documentElement.scrollHeight <= window.innerHeight,
  );
  expect(fits).toBe(true);
});
