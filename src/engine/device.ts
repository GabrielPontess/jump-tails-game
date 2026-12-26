/** Celular ou tablet: o dedo é o comando principal. */
export function isTouchDevice(): boolean {
  return matchMedia('(pointer: coarse)').matches;
}
