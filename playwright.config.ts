import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173/jump-tails-game/';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Mais navegadores ao mesmo tempo disputam CPU e deixam o jogo lento durante o teste.
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'celular', use: devices['Pixel 7'] },
  ],
  // Testa o build de verdade, no mesmo caminho do GitHub Pages.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
