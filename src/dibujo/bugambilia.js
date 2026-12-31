// Una bugambilia que cae sobre la barda: hojas atrás, flor encima. Se dibuja en
// cm, con `y` hacia abajo.
import { rango, una } from "../base/rng.js";
import { disco, VUELTA } from "./lienzo.js";
import { mancha, trazo } from "./plumilla.js";
import { TINTA, TINTAS, cuarto, medio, nopal, rosa } from "../piezas/tintas.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G, P } from "./lienzo.js" */

/** El color propio del patio. */
export const FLOR = [
  rosa.base,
  medio(rosa.base, rosa.luz),
  cuarto(rosa.base, rosa.sombra),
];
const HOJA = [cuarto(nopal.base, nopal.luz), nopal.base];
const MATA = {
  hondo: cuarto(nopal.sombra, nopal.base),
  filo: 0.35,
  // Por cada cm de radio: cuántas hojas y cuántas flores.
  hojas: 2.4,
  flores: 3.8,
  hoja: { largo: [1.5, 2.6], w: 1.1 },
  flor: {
    tam: [0.95, 1.5],
    petalos: 3,
    hondo: 0.62,
    punta: 1.3,
    ojo: 0.24,
    filo: 0.17,
  },
  // Hacia la orilla hay más flor.
  orilla: 0.6,
};
/** Tres brácteas y su florecita blanca.
 * @type {(g: G, r: Azar, x: number, y: number, q: number) => void} */
function flor(g, r, x, y, q) {
  const { petalos, hondo, ojo, punta, filo } = MATA.flor;
  const gira = r() * VUELTA;
  g.beginPath();
  for (let i = 0; i < petalos; i++) {
    const a = gira + (i * VUELTA) / petalos;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    const k = q * hondo;
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + cx * k - cy * q,
      y + cy * k + cx * q,
      x + cx * q * punta,
      y + cy * q * punta,
    );
    g.quadraticCurveTo(x + cx * k + cy * q, y + cy * k - cx * q, x, y);
  }
  g.fillStyle = una(r, FLOR);
  g.fill();
  g.strokeStyle = TINTA;
  g.lineWidth = q * filo;
  g.stroke();
  disco(g, x, y, q * ojo, TINTAS.papel);
}
/** Un macizo por cada bola: x, y y radio (cm).
 * @type {(g: G, r: Azar, bolas: number[][]) => void} */
export function bugambilia(g, r, bolas) {
  const { hojas, flores, hoja, orilla, filo, hondo } = MATA;
  for (const [x, y, q] of bolas) mancha(g, r, x, y, q + filo, TINTA, 1);
  for (const [x, y, q] of bolas) mancha(g, r, x, y, q - filo, hondo, 1);
  /** @type {(bola: number[], haz: (x: number, y: number, a: number) => void) => void} */
  const riega = ([x, y, q], haz) => {
    const a = r() * VUELTA;
    const k = q * r() ** orilla;
    haz(x + k * Math.cos(a), y + k * Math.sin(a), a);
  };
  for (const bola of bolas)
    for (let i = 0; i < bola[2] * hojas; i++)
      riega(bola, (x, y, a) => {
        const largo = rango(r, hoja.largo);
        /** @type {P[]} */
        const pts = [0, 1 / 2, 1].map((k) => [
          x + k * largo * Math.cos(a),
          y + k * largo * Math.sin(a) + k * k,
        ]);
        trazo(g, pts, hoja.w + filo, TINTA);
        trazo(g, pts, hoja.w, una(r, HOJA));
      });
  for (const bola of bolas)
    for (let i = 0; i < bola[2] * flores; i++)
      riega(bola, (x, y) => flor(g, r, x, y, rango(r, MATA.flor.tam)));
}
