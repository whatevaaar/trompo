// Vectores 3D sin estado: cada operación devuelve uno nuevo.
/** @typedef {{ x: number, y: number, z: number }} Vec */

/** @type {(x?: number, y?: number, z?: number) => Vec} */
export const vec = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const ARRIBA = Object.freeze(vec(0, 1, 0));

/** a + b·k @type {(a: Vec, b: Vec, k?: number) => Vec} */
export const mas = (a, b, k = 1) => ({
  x: a.x + b.x * k,
  y: a.y + b.y * k,
  z: a.z + b.z * k,
});
/** @type {(a: Vec, b: Vec) => Vec} */
export const menos = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
/** @type {(a: Vec, k: number) => Vec} */
export const por = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
/** @type {(a: Vec, b: Vec) => number} */
export const punto = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
/** @type {(a: Vec, b: Vec) => Vec} */
export const cruz = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
/** @type {(a: Vec) => number} */
export const largo = (a) => Math.hypot(a.x, a.y, a.z);

const NADA = 1e-9;
/** El unitario de a, o `si` cuando a no tiene dirección.
 * @type {(a: Vec, si?: Vec) => Vec} */
export function unidad(a, si = ARRIBA) {
  const l = largo(a);
  return l > NADA ? por(a, 1 / l) : { ...si };
}
/** Gira v alrededor del unitario k (Rodrigues).
 * @type {(v: Vec, k: Vec, ang: number) => Vec} */
export function gira(v, k, ang) {
  const c = Math.cos(ang);
  return mas(
    mas(por(v, c), cruz(k, v), Math.sin(ang)),
    k,
    punto(k, v) * (1 - c),
  );
}
