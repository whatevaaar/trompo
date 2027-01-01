// Del tiro al trompo en el aire (ADR 0006). La cuerda da la misma energía a
// todos: uno pesado sale más lento, pero le cuesta más frenarse.
import { mezcla } from "../base/num.js";
import { gira, por, unidad, vec } from "../base/vec.js";
import { ponGiro } from "../fisica/cuerpo.js";
import { G, alturaPiso } from "../fisica/mundo.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */

/**
 * @typedef {object} Tiro
 * @property {number} x       dónde cae (cm)
 * @property {number} z
 * @property {number} fuerza  0 a 1: qué tan de golpe cae
 * @property {number} jalon   0 a 1: qué tan rápido se jaló la cuerda
 * @property {1 | -1} mano    derecho o zurdo: hacia dónde gira
 * @property {number} ladeo   hacia dónde se inclina al salir (rad)
 */

export const CUERDA = {
  // g·cm²/s² que entrega un buen jalón.
  energia: 15e6,
};
// Las tres zonas del jalón (ADR 0016): hasta qué rapidez llega cada una, con
// qué parte del giro sale (al empezar y al acabar la zona), qué tan ladeado
// (rad), cuánto más raspa la punta y cuánto más rápido embiste.
/** @typedef {keyof typeof JALON} Zona */
export const JALON = {
  corto: { hasta: 0.35, giro: [0.68, 0.86], ladeo: 0.02, gasta: 1, pega: 1 },
  bueno: { hasta: 0.72, giro: [1, 1], ladeo: 0.03, gasta: 1, pega: 1 },
  madre: { hasta: 1, giro: [1.5, 1.5], ladeo: 0.12, gasta: 1.7, pega: 1.35 },
};
/** @type {(jalon: number) => Zona} */
export const zonaDe = (jalon) =>
  jalon < JALON.corto.hasta
    ? "corto"
    : jalon < JALON.bueno.hasta
      ? "bueno"
      : "madre";
const VUELO = {
  // De dónde sale (cm): atrás del círculo; más alto con más fuerza, y
  // sin salirse de la pantalla en el camino.
  atras: 24,
  alto: [4, 16],
  // Cuánto tarda en caer (s).
  dura: [0.65, 0.65],
};

/** El giro (rad/s) que da un buen jalón. @type {(t: Trompo) => number} */
export const giroNominal = (t) =>
  Math.sqrt((2 * CUERDA.energia) / t.forma.giro);
/** El giro de salida (rad/s), sin signo. @type {(t: Trompo, jalon: number) => number} */
export function giroDeSalida(t, jalon) {
  const { hasta, giro } = JALON[zonaDe(jalon)];
  return giroNominal(t) * mezcla(giro[0], giro[1], jalon / hasta);
}

/** Desde dónde lanza el lado i de n: repartidos en ángulos iguales alrededor del
 * ruedo, y el 0 siempre desde la cámara. → hacia allá, unitario.
 * @type {(i: number, n: number) => { x: number, z: number }} */
export function puesto(i, n) {
  const a = (2 * Math.PI * i) / n;
  // El de enfrente, enfrente exacto: el seno de media vuelta no da cero.
  const x = 2 * i === n ? 0 : Math.sin(a);
  return { x, z: Math.cos(a) };
}

/** Suelta el trompo hacia su meta, desde su `puesto`.
 * @type {(t: Trompo, tiro: Tiro, desde: { x: number, z: number }, relieve?: Relieve) => void} */
export function lanza(t, tiro, desde, relieve) {
  const [bajo, alto] = VUELO.alto;
  const [lento, veloz] = VUELO.dura;
  const s = mezcla(lento, veloz, tiro.fuerza);
  const [x0, z0] = [desde.x * VUELO.atras, desde.z * VUELO.atras];
  const y0 = mezcla(bajo, alto, tiro.fuerza);
  const y1 = alturaPiso(tiro.x, tiro.z, relieve) + t.forma.cm;
  t.pos = vec(x0, y0, z0);
  t.vel = vec(
    (tiro.x - x0) / s,
    (y1 - y0) / s + (G * s) / 2,
    (tiro.z - z0) / s,
  );
  const eje = vec(Math.cos(tiro.ladeo), 0, Math.sin(tiro.ladeo));
  t.eje = unidad(gira(vec(0, 1, 0), eje, JALON[zonaDe(tiro.jalon)].ladeo));
  t.L = por(t.L, 0);
  t.gasta = JALON[zonaDe(tiro.jalon)].gasta;
  ponGiro(t, tiro.mano * giroDeSalida(t, tiro.jalon));
  t.dentro = true;
}
