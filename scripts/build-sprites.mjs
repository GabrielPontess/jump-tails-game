// Converte os GIFs do personagem em spritesheets verticais (um quadro abaixo do outro).
// O canvas não anima GIF: ele sempre desenha o primeiro quadro.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

for (const name of ['tails-run', 'tails-jump']) {
  const gif = sharp(path(`../assets-source/${name}.gif`), { animated: true });
  const { width, height, pageHeight, pages } = await gif.metadata();

  await sharp(await gif.raw().toBuffer(), {
    raw: { width, height: pageHeight * pages, channels: 4 },
  })
    .png({ palette: true })
    .toFile(path(`../public/assets/images/${name}.png`));

  console.log(`${name}: ${pages} quadros de ${width}x${pageHeight} (altura total ${height})`);
}
