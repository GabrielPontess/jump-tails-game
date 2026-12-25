// Gera as imagens do jogo a partir dos originais em assets-source.
// Tudo sai no tamanho real do desenho: 1 pixel da imagem = 1 pixel de arte.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const pack = (name) => path(`../assets-source/sunny-land/${name}.png`);
const output = (name) => path(`../public/assets/images/${name}.png`);
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

/** Junta imagens de mesmo tamanho, lado a lado ou uma abaixo da outra. */
async function join(tiles, direction, name) {
  const { width, height } = await sharp(tiles[0]).metadata();
  const across = direction === 'row';
  await sharp({
    create: {
      width: across ? width * tiles.length : width,
      height: across ? height : height * tiles.length,
      channels: 4,
      background: TRANSPARENT,
    },
  })
    .composite(
      tiles.map((input, i) => ({
        input,
        left: across ? i * width : 0,
        top: across ? 0 : i * height,
      })),
    )
    .png()
    .toFile(output(name));
}

const crop = (file, left, top, width, height) =>
  sharp(file).extract({ left, top, width, height }).png().toBuffer();

/** Os GIFs de Tails estão ampliados cerca de 10 vezes. Cada quadro volta a 41x49. */
async function tailsFrames(name) {
  const file = path(`../assets-source/${name}.gif`);
  const { pages } = await sharp(file, { animated: true }).metadata();
  return Promise.all(
    Array.from({ length: pages }, (_, page) =>
      sharp(file, { page }).resize(41, 49, { fit: 'fill', kernel: 'nearest' }).png().toBuffer(),
    ),
  );
}

await mkdir(path('../public/assets/images'), { recursive: true });

const run = await tailsFrames('tails-run');
await join(run, 'column', 'tails-run');
await join(await tailsFrames('tails-jump'), 'column', 'tails-jump');
await sharp(run[0])
  .extract({ left: 0, top: 8, width: 41, height: 41 })
  .resize(164, 164, { kernel: 'nearest' })
  .png()
  .toFile(output('icon'));

await sharp(pack('back')).toFile(output('sky'));
await sharp(pack('tree')).toFile(output('tree'));
await sharp(pack('big-crate')).toFile(output('crate'));

// A mata original é tão escura que o gambá some na frente dela.
await sharp(pack('middle'))
  .ensureAlpha()
  .linear([0.7, 0.7, 0.7, 1], [38, 62, 66, 0])
  .toFile(output('forest'));

await join(Array(3).fill(await sharp(pack('spikes')).png().toBuffer()), 'row', 'spikes');
await join(
  await Promise.all(Array.from({ length: 6 }, (_, i) => crop(pack('oposum'), i * 36, 0, 36, 28))),
  'column',
  'opossum',
);
await join(
  await Promise.all(
    Array.from({ length: 4 }, (_, i) =>
      sharp(pack(`eagle-attack-${i + 1}`))
        .png()
        .toBuffer(),
    ),
  ),
  'column',
  'eagle',
);
const gem = await Promise.all(
  Array.from({ length: 5 }, (_, i) =>
    sharp(pack(`gem-${i + 1}`))
      .png()
      .toBuffer(),
  ),
);
await join(gem, 'column', 'gem');
// A dourada é a mesma gema com o matiz girado de roxo para amarelo.
const gold = gem.map((frame) =>
  sharp(frame).modulate({ hue: 130, saturation: 1.6, brightness: 1.25 }).png().toBuffer(),
);
await join(await Promise.all(gold), 'column', 'gem-gold');
// Chão: um bloco de grama em cima de um de terra.
await join(
  [await crop(pack('tileset'), 48, 16, 16, 16), await crop(pack('tileset'), 48, 48, 16, 16)],
  'column',
  'ground',
);
