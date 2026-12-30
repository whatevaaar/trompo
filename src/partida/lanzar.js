// Del tiro al trompo en el aire (ADR 0006). La cuerda da la misma energía a
// todos: uno pesado sale más lento, pero le cuesta más frenarse.
import { mezcla } from "../base/num.js";
import { gira, por, unidad, vec } from "../base/vec.js";
import { ponGiro } from "../fisica/cuerpo.js";
import { G, alturaPiso } from "../fisica/mundo.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */

/**
 * @typedef {object} Tiro
 * @property {number} x       dónde cae (cm)
 * @property {number} z
 * @property {number} fuerza  0 a 1: qué tan de golpe cae
 * @property {number} jalon   0 a 1: qué tan bien se jaló la cuerda
 * @property {1 | -1} mano    derecho o zurdo: hacia dónde gira
 * @property {number} ladeo   hacia dónde se inclina un mal jalón (rad)
 */

export const CUERDA = {
  // g·cm²/s² que entrega un jalón perfecto.
  energia: 15e6,
  // El piso: sin jalar sale con esta parte del giro, inclinado esto (rad).
  minimo: 0.62,
  ladeo: 0.05,
};
const VUELO = {
  // De dónde sale (cm): atrás del círculo; más alto con más fuerza.
  atras: 24,
  alto: [22, 70],
  // Cuánto tarda en caer (s).
  dura: [0.4, 0.4],
};

/** El giro de salida (rad/s), sin signo. @type {(t: Trompo, jalon: number) => number} */
export const giroDeSalida = (t, jalon) =>
  Math.sqrt((2 * CUERDA.energia) / t.forma.giro) *
  mezcla(CUERDA.minimo, 1, jalon);

/** Suelta el trompo hacia su meta. `lado`: 1 cerca de la cámara, -1 enfrente.
 * @type {(t: Trompo, tiro: Tiro, lado: 1 | -1) => void} */
export function lanza(t, tiro, lado) {
  const [bajo, alto] = VUELO.alto;
  const [lento, veloz] = VUELO.dura;
  const s = mezcla(lento, veloz, tiro.fuerza);
  const z0 = lado * VUELO.atras;
  const y0 = mezcla(bajo, alto, tiro.fuerza);
  const y1 = alturaPiso(tiro.x, tiro.z) + t.forma.cm;
  t.pos = vec(0, y0, z0);
  t.vel = vec(tiro.x / s, (y1 - y0) / s + (G * s) / 2, (tiro.z - z0) / s);
  const eje = vec(Math.cos(tiro.ladeo), 0, Math.sin(tiro.ladeo));
  t.eje = unidad(gira(vec(0, 1, 0), eje, (1 - tiro.jalon) * CUERDA.ladeo));
  t.L = por(t.L, 0);
  ponGiro(t, tiro.mano * giroDeSalida(t, tiro.jalon));
  t.dentro = true;
}
