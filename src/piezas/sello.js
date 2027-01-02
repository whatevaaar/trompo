// Cómo se ve un trompo y de quién era cada pieza ganada (ADR 0039): el tuyo se ve
// siempre como es (`pintaDeTrompo`), y cada ganada lleva quemado el sello de su vecino
// (ADR 0042).
import { FAMILIAS, pintaDe, seConoce } from "./familias.js";
import { puestas } from "./juego.js";
import { paraDibujar } from "./pintado.js";
import { pintaDe as deGanada, vecinoDe } from "./trofeos.js";
/** @import { Lugar } from "./catalogo.js" */
/** @import { Ejemplar } from "./coleccion.js" */
/** @import { Juego, Trompo } from "./juego.js" */
/** @import { Colores, Pinta } from "./pinta.js" */

/**
 * @typedef {object} Sello
 * @property {string} vecino   su clave
 * @property {string} nombre   cómo se llama
 * @property {Colores} colores  los del trompo del que salió
 *
 * @typedef {Partial<Record<Lugar, Pick<Sello, "vecino">>>} Sellos  los de un trompo; lo
 *   que falte no lleva
 */

/** Un trompo como es, sin importar qué traiga puesto: el arte de su modelo, o como lo
 * pintaste. Uno que esta versión no conoce se ve como del patio. Sin nombre tuyo, el de
 * fábrica o el de su pinta. @type {(t: Trompo) => Pinta} */
export function pintaDeTrompo(t) {
  const { familia, modelo, nombre, pinta } = t;
  if (!seConoce(t)) return paraDibujar(pinta, nombre);
  const deFabrica = FAMILIAS[familia].modelos[modelo].nombre;
  return pintaDe(familia, modelo, nombre || deFabrica);
}

/** El sello de una pieza; no llevan las de siempre, ni las que no eran de nadie.
 * @type {(e: Ejemplar) => Sello | null} */
export function selloDe(e) {
  const nombre = vecinoDe(e);
  if (!e.origen || !nombre) return null;
  return {
    vecino: e.origen.vecino,
    nombre,
    colores: deGanada(e).colores,
  };
}
/** Los de las tres que trae. @type {(j: Juego, t: Trompo) => Partial<Record<Lugar, Sello>>} */
export const sellosDe = (j, t) =>
  Object.fromEntries(
    puestas(j, t).flatMap((e) => {
      const sello = selloDe(e);
      return sello ? [[e.lugar, sello]] : [];
    }),
  );
