export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}assets/${path}`;
}

const IMAGES = {
  background: 'background.jpg',
  clouds: 'clouds.png',
  grass: 'grass.png',
  pipe: 'pipe.png',
  spikes: 'spikes.png',
  run: 'tails-run.png',
  jump: 'tails-jump.png',
  death: 'tails-death.png',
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
