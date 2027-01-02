// Los dos gestos rápidos: el jalón de la cuerda (ADR 0012 y 0016), donde la
// rapidez decide el giro y el largo, la fuerza con la que cae; y el latigazo de
// la embestida (ADR 0014).
// Puro: recibe los puntos del dedo con su hora y no toca la pantalla.
import { rampa } from "../base/num.js";

/** @typedef {{ x: number, y: number, t: number }} Muestra  píxeles y ms */
/** @typedef {-1 | 0 | 1} Lado  izquierda, sin decir, derecha */
/** @typedef {{ fuerza: number, jalon: number, lado: Lado }} Jalon  lo demás, de 0 a 1 */

export const GESTO = {
  // Largos, en partes del alto de la pantalla. Soltar con menos que esto es
  // arrepentirse: no hay tiro.
  minimo: 0.025,
  // Con este largo ya se aprovecha toda la rapidez.
  tramo: 0.05,
  // Largo para fuerza 0 y 1.
  largo: [0.05, 0.15],
  // Rapidez (altos por segundo) para 0 y 1. Qué giro da cada una lo dicen las
  // zonas del jalón (`JALON`, en src/partida/lanzar.js).
  baja: [0.3, 3.2],
  // Para irse de lado, lo que se abre (partes de lo que se jaló): unos 12 grados.
  // Con menos va derecho, y eso es no decir.
  abre: 0.2,
};
export const LATIGO = {
  // Solo cuenta lo último antes de soltar (ms): detenerse es arrepentirse.
  cuenta: 110,
  // Lo menos que se mueve (partes del alto) y qué rapidez (altos por segundo)
  // da potencia 0 y 1.
  minimo: 0.025,
  rapidez: [0.35, 1.8],
};
// Con el dedo ya puesto, un latigazo es lo de estos últimos ms.
const TRAMO = 90;
// Un dedo quieto no avisa: empezó a moverse a lo más un cuadro (ms) antes.
const CUADRO = 16;
// Temblar o rodar el dedo así de poco (px) todavía es estar quieto.
const TIEMBLA = 6;
/** Si se acaba el tiempo, el juego lanza por ti: cae suave y con menos giro. */
/** @type {Jalon} */
export const SIN_JALAR = { fuerza: 0, jalon: 0, lado: 0 };
const MS = 1000;

/** Cuánto se ha jalado (px). De lado también cuenta; hacia arriba, no.
 * @type {(dx: number, dy: number) => number} */
const jalado = (dx, dy) => Math.hypot(dx, Math.max(0, dy));
/** Hacia qué lado va el jalón (ADR 0043). `H`, el alto: con poco todavía no se sabe.
 * @type {(dx: number, dy: number, H: number) => Lado} */
export function ladoDe(dx, dy, H) {
  const tramo = jalado(dx, dy);
  if (tramo / H < GESTO.minimo || Math.abs(dx) < GESTO.abre * tramo) return 0;
  return dx < 0 ? -1 : 1;
}

/** Lee el jalón completo. Esperar con la cuerda en la mano no cuesta: el reloj
 * corre desde que baja. → null si se arrepintió.
 * @type {(m: Muestra[], H: number) => Jalon | null} */
export function lee(m, H) {
  if (!m.length) return null;
  const { x: x0, y: y0 } = m[0];
  /** @type {(q: Muestra) => number} */
  const baja = (q) => jalado(q.x - x0, q.y - y0) / H;
  const fin = m[m.length - 1];
  if (baja(fin) < GESTO.minimo) return null;
  const hondo = m.reduce((a, q) => (baja(q) > baja(a) ? q : a), m[0]);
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
    // El de donde se suelta, que es el que se ve: se puede cambiar de idea.
    lado: ladoDe(fin.x - x0, fin.y - y0, H),
  };
}

/** @typedef {{ dx: number, dy: number, potencia: number }} Latigazo  px; 0 a 1 */
/** Lee un latigazo: hacia dónde iba el dedo al soltar y qué tan rápido.
 * → null si iba despacio o ya se había detenido.
 * @type {(m: Muestra[], H: number) => Latigazo | null} */
export function latigazo(m, H) {
  const b = m.at(-1);
  if (!b) return null;
  const a = m.find((q) => b.t - q.t <= LATIGO.cuenta) ?? b;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const largo = Math.hypot(dx, dy) / H;
  const rapidez = (largo / Math.max(1, b.t - a.t)) * MS;
  const [lento, veloz] = LATIGO.rapidez;
  if (largo < LATIGO.minimo || rapidez < lento) return null;
  return { dx, dy, potencia: rampa(rapidez, lento, veloz) };
}
/** El último tramo de un dedo que ya estaba puesto, desde que arrancó: lo que
 * hizo antes no le cambia el rumbo ni la potencia.
 * @type {(m: Muestra[]) => Muestra[]} */
export function ultimo(m) {
  const b = m.at(-1);
  if (!b) return [];
  const i = m.findIndex((q) => b.t - q.t <= TRAMO);
  const tramo = m.slice(i);
  if (i > 0)
    tramo.unshift({ ...m[i - 1], t: Math.max(m[i - 1].t, m[i].t - CUADRO) });
  const [a] = tramo;
  const sale = tramo.findLastIndex(
    (q) => Math.hypot(q.x - a.x, q.y - a.y) < TIEMBLA,
  );
  return tramo.slice(sale);
}
