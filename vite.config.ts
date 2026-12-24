import { defineConfig } from 'vitest/config';

export default defineConfig({
  // O GitHub Pages serve o jogo em /<nome-do-repositório>/.
  base: '/jump-tails-game/',
  test: { include: ['tests/**/*.test.ts'] },
});
