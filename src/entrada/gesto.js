// El gesto de lanzar (ADR 0008): el dedo sube y jala de regreso, como la
// cuerda. Subir decide dónde cae y con qué fuerza; el jalón, el giro.
// Puro: recibe los puntos del dedo con su hora y no toca la pantalla.
import { entre, mezcla, rampa } from "../base/num.js";

/** @typedef {{ x: number, y: number, t: number }} Muestra  píxeles y ms */
/** @typedef {{ x: number, z: number }} Meta  cm en la mesa */

export const GESTO = {
  // Menos que esto hacia arriba (parte del alto) no es un tiro.
  minimo: 0.05,
  // Subir esto (partes del alto) lleva del borde cercano al de enfrente.
  cerca: 0.08,
  lejos: 0.42,
  // De lado: cm por ancho de pantalla.
  lado: 62,
  // Rapidez de subida (altos por segundo) para fuerza 0 y 1.
  sube: [0.5, 2.6],
  // Jalón: qué tan rápido baja (altos/s) y qué tanto (partes del alto).
  baja: [0.3, 2.2],
  tramo: [0.02, 0.12],
  // Detenerse arriba le quita al jalón: gratis hasta 90 ms, todo a los 400.
  pausa: [90, 400],
};
/** Quien suelta sin jalar no hace nada mal: el juego jala por él. */
export const SIN_JALAR = 0;
const MS = 1000;

/** @type {(m: Muestra[]) => number} */
const cima = (m) => m.reduce((k, q, i) => (q.y < m[k].y ? i : k), 0);

/** Dónde cae si el dedo subió dx, dy píxeles (dy > 0, hacia arriba).
 * @type {(dx: number, dy: number, W: number, H: number, borde: number) => Meta} */
export function apunta(dx, dy, W, H, borde) {
  const z = mezcla(borde, -borde, rampa(dy / H, GESTO.cerca, GESTO.lejos));
  const x = (dx / W) * GESTO.lado;
  const k = Math.min(1, borde / (Math.hypot(x, z) || 1));
  return { x: x * k, z: z * k };
}

/** Lee el gesto completo. → null si no subió lo suficiente.
 * @type {(m: Muestra[], W: number, H: number, borde: number) =>
 *   (Meta & { fuerza: number, jalon: number }) | null} */
export function lee(m, W, H, borde) {
  if (m.length < 2) return null;
  const k = cima(m);
  const [ini, alto, fin] = [m[0], m[k], m[m.length - 1]];
  const dy = ini.y - alto.y;
  if (dy < GESTO.minimo * H) return null;
  const sube = (dy / H / Math.max(1, alto.t - ini.t)) * MS;
  return {
    ...apunta(alto.x - ini.x, dy, W, H, borde),
    fuerza: rampa(sube, GESTO.sube[0], GESTO.sube[1]),
    jalon: jalon(m, k, fin, H),
  };
}

/** @type {(m: Muestra[], k: number, fin: Muestra, H: number) => number} */
function jalon(m, k, fin, H) {
  const alto = m[k];
  const tramo = (fin.y - alto.y) / H;
  if (tramo < GESTO.tramo[0]) return SIN_JALAR;
  // La pausa va de la cima a la última muestra que sigue pegada a ella.
  let sale = alto.t;
  for (const q of m.slice(k))
    if (q.y - alto.y < GESTO.tramo[0] * H) sale = q.t;
    else break;
  const rapidez = (tramo / Math.max(1, fin.t - sale)) * MS;
  const pausa = rampa(sale - alto.t, GESTO.pausa[0], GESTO.pausa[1]);
  return entre(
    rampa(rapidez, GESTO.baja[0], GESTO.baja[1]) *
      rampa(tramo, 0, GESTO.tramo[1]) *
      (1 - pausa),
    0,
    1,
  );
}
