export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}assets/${path}`;
}

const IMAGES = {
  sky: 'sky.png',
  forest: 'forest.png',
  tree: 'tree.png',
  ground: 'ground.png',
  crate: 'crate.png',
  spikes: 'spikes.png',
  opossum: 'opossum.png',
  eagle: 'eagle.png',
  gem: 'gem.png',
  gemGold: 'gem-gold.png',
  run: 'tails-run.png',
  jump: 'tails-jump.png',
} as const;

export type Images = Record<keyof typeof IMAGES, HTMLImageElement>;

export async function loadImages(): Promise<Images> {
  const entries = await Promise.all(
    Object.entries(IMAGES).map(async ([name, file]) => {
      const image = new Image();
      image.src = assetUrl(`images/${file}`);
      await image.decode();
      return [name, image] as const;
    }),
  );
  return Object.fromEntries(entries) as Images;
}
