// El jalón de la cuerda (ADR 0012): qué tan rápido decide el giro; qué tan
// largo, la fuerza con la que cae. Apuntar es otro gesto.
// Puro: recibe los puntos del dedo con su hora y no toca la pantalla.
import { rampa } from "../base/num.js";

/** @typedef {{ x: number, y: number, t: number }} Muestra  píxeles y ms */
/** @typedef {{ fuerza: number, jalon: number }} Jalon  de 0 a 1 */

export const GESTO = {
  // Largos, en partes del alto de la pantalla. Soltar con menos que esto es
  // arrepentirse: no hay tiro.
  minimo: 0.025,
  // Con este largo ya se aprovecha toda la rapidez.
  tramo: 0.05,
  // Largo para fuerza 0 y 1.
  largo: [0.05, 0.15],
  // Rapidez (altos por segundo) para giro 0 y 1.
  baja: [0.3, 2.2],
};
/** Si se acaba el tiempo, el juego lanza por ti: cae suave y con menos giro. */
export const SIN_JALAR = { fuerza: 0, jalon: 0 };
const MS = 1000;

/** Lee el jalón completo. Esperar con la cuerda en la mano no cuesta: el reloj
 * corre desde que baja. → null si se arrepintió.
 * @type {(m: Muestra[], H: number) => Jalon | null} */
export function lee(m, H) {
  if (!m.length) return null;
  const y0 = m[0].y;
  /** @type {(q: Muestra) => number} */
  const baja = (q) => (q.y - y0) / H;
  if (baja(m[m.length - 1]) < GESTO.minimo) return null;
  const hondo = m.reduce((a, q) => (q.y > a.y ? q : a), m[0]);
  let sale = m[0];
  for (const q of m) {
    if (q === hondo) break;
    if (baja(q) < GESTO.minimo) sale = q;
  }
  const tramo = baja(hondo);
  const rapidez = ((tramo - baja(sale)) / Math.max(1, hondo.t - sale.t)) * MS;
  return {
    fuerza: rampa(tramo, GESTO.largo[0], GESTO.largo[1]),
    jalon:
      rampa(rapidez, GESTO.baja[0], GESTO.baja[1]) *
      rampa(tramo, 0, GESTO.tramo),
  };
}
