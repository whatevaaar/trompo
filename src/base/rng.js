// Azar con semilla: la misma semilla da siempre la misma secuencia.
/** @typedef {() => number} Azar uniforme en [0, 1) */

// Constantes de mulberry32.
const M = { paso: 0x6d2b79f5, a: 15, b: 7, c: 61, d: 14, rango: 4294967296 };

/** @type {(semilla: number) => Azar} */
export function azar(semilla) {
  let s = semilla | 0;
  return () => {
    s = (s + M.paso) | 0;
    let t = Math.imul(s ^ (s >>> M.a), 1 | s);
    t = (t + Math.imul(t ^ (t >>> M.b), M.c | t)) ^ t;
    return ((t ^ (t >>> M.d)) >>> 0) / M.rango;
  };
}
// Constantes de FNV-1a.
const F = { empieza: 2166136261, primo: 16777619 };
/** La semilla de un texto: el mismo da siempre la misma.
 * @type {(texto: string) => number} */
export const deTexto = (texto) =>
  Array.from(texto).reduce(
    (h, letra) => Math.imul(h ^ (letra.codePointAt(0) ?? 0), F.primo),
    F.empieza,
  );
/** Normal de media 0 y desviación 1 (Box-Muller). @type {(r: Azar) => number} */
export const normal = (r) =>
  Math.sqrt(2 * -Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** Un número del rango. @type {(r: Azar, par: number[]) => number} */
export const rango = (r, [a, b]) => a + (b - a) * r();
/** Uno de la lista. @type {<T>(r: Azar, l: readonly T[]) => T} */
export const una = (r, l) => l[Math.floor(r() * l.length)];
