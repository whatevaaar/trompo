/** @type {(v: number, lo: number, hi: number) => number} */
export const entre = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** 0 en `lo`, 1 en `hi`, recto en medio. @type {(v: number, lo: number, hi: number) => number} */
export const rampa = (v, lo, hi) => entre((v - lo) / (hi - lo), 0, 1);
/** @type {(a: number, b: number, k: number) => number} */
export const mezcla = (a, b, k) => a + (b - a) * k;
/** Una lista de n cosas. @type {<T>(n: number, f: (i: number) => T) => T[]} */
export const lista = (n, f) => Array.from({ length: n }, (_, i) => f(i));
