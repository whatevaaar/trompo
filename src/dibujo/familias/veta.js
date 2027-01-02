// La veta de la madera: la de una tabla cruda y la de la que apenas se asoma.
import { lista } from "../../base/num.js";
import { rango } from "../../base/rng.js";
import { VUELTA } from "../lienzo.js";
import { trazo } from "../plumilla.js";
/** @import { Azar } from "../../base/rng.js" */
/** @import { G, P } from "../lienzo.js" */

// La veta: trazos largos que se mecen, más juntos hacia la orilla de la tabla.
const VETA = { pasos: 10, mece: 9, riza: 0.9, pasa: 60 };
/** De un lado al otro, a lo largo de x.
 * @type {(g: G, r: Azar, en: { y: number[], x: number[], n: number, w: number[] }, colores: string[]) => void} */
export function veta(g, r, { y, x, n, w }, colores) {
  for (let i = 0; i < n; i++) {
    const alto = y[0] + ((y[1] - y[0]) * (i + r())) / n;
    const f = r() * VUELTA;
    const desde = rango(r, [x[0] - VETA.pasa, (x[0] + x[1]) / 2]);
    const hasta = rango(r, [(x[0] + x[1]) / 2, x[1] + VETA.pasa]);
    /** @type {P[]} */
    const pts = lista(VETA.pasos, (k) => [
      desde + ((hasta - desde) * k) / (VETA.pasos - 1),
      alto + Math.sin(f + k * VETA.riza) * VETA.mece,
    ]);
    trazo(g, pts, rango(r, w), colores[i % colores.length]);
  }
}
