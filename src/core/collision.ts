/** Retângulo com origem embaixo à esquerda. `y` é a altura em relação ao chão. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Hitbox {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
}

export function hitboxAt(x: number, y: number, hitbox: Hitbox): Rect {
  return {
    x: x + hitbox.offsetX,
    y: y + hitbox.offsetY,
    width: hitbox.width,
    height: hitbox.height,
  };
}

/** Encostar na borda não conta como colisão. */
export function overlaps(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  );
}
