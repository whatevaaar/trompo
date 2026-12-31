// Orillas redondas hechas a mano: círculos que tiemblan, su relleno y el
// repaso de tinta. En centímetros, desde el centro.
import { lista } from "../base/num.js";
import { rango } from "../base/rng.js";
import { TINTA } from "../piezas/tintas.js";
import { polar, traza, VUELTA } from "./lienzo.js";
import { trazo } from "./plumilla.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G } from "./lienzo.js" */

/** @typedef {(a: number) => number} Orilla  el radio (cm) a cada ángulo */

const PULSO = {
  ondas: [7, 17, 41],
  pesa: [0.5, 0.32, 0.22],
  corre: [1, 3, 5],
};
const ARO = 720;
export const FILO = {
  largo: [0.25, 1],
  paso: 40,
  w: [0.75, 1.45],
  punta: 0.35,
};

/** @type {(orilla: number[], f: number) => Orilla} */
export const pulso =
  ([q, tiembla], f) =>
  (a) =>
    PULSO.ondas.reduce(
      (s, n, i) =>
        s + tiembla * PULSO.pesa[i] * Math.sin(a * n + f * PULSO.corre[i]),
      q,
    );
/** Todas las de una tabla: radio (cm) y cuánto tiembla la mano.
 * @type {<K extends string>(tabla: Record<K, number[]>) => Record<K, Orilla>} */
export const orillas = (tabla) =>
  /** @type {any} */ (
    Object.fromEntries(
      Object.entries(tabla).map(([k, v], i) => [
        k,
        pulso(/** @type {number[]} */ (v), i + 1),
      ]),
    )
  );
/** Relleno entre dos orillas, o hasta el centro.
 * @type {(g: G, fuera: Orilla, dentro: Orilla | null, color: string) => void} */
export function aro(g, fuera, dentro, color) {
  const vuelta = lista(ARO + 1, (i) => (i * VUELTA) / ARO);
  const pts = vuelta.map((a) => polar(fuera(a), a));
  if (dentro) pts.push(...vuelta.reverse().map((a) => polar(dentro(a), a)));
  traza(g, pts);
  g.fillStyle = color;
  g.fill();
}
/** Arco de plumilla.
 * @type {(g: G, q: number, a: number, d: number, w: number, color: string) => void} */
export const arco = (g, q, a, d, w, color) =>
  trazo(g, [polar(q, a), polar(q, a + d / 2), polar(q, a + d)], w, color);
/** Repasa una orilla con tinta, a tramos.
 * @type {(g: G, r: Azar, orilla: Orilla, w: number) => void} */
export function filo(g, r, orilla, w) {
  for (let a = 0; a < VUELTA;) {
    const largo = rango(r, FILO.largo);
    const n = Math.ceil(largo * FILO.paso);
    const pts = lista(n + 1, (k) => {
      const t = a + (largo * k) / n;
      return polar(orilla(t), t);
    });
    trazo(g, pts, w * rango(r, FILO.w), TINTA, FILO.punta);
    a += largo;
  }
}
