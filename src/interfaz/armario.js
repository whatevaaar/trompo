// Las piezas de tu trompo (ADR 0032 y 0039): qué traes puesto, cómo está y por qué algo
// no se puede. Todo sale del juego guardado, que se vuelve a leer antes de cada acción.
import { LUGARES } from "../piezas/catalogo.js";
import {
  activo,
  armadoDe,
  danoDe,
  pon,
  quita,
  seApuesta,
} from "../piezas/juego.js";
import { sellosDe } from "../piezas/sello.js";
import { VECINOS } from "../piezas/trofeos.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Estados } from "../piezas/coleccion.js" */
/** @import { Archivo } from "./archivo.js" */

/** «Don Clavo», o «Chispa y La Seño». @type {(quienes: string[]) => string} */
export const seLlaman = (quienes) => quienes.map((q) => VECINOS[q]).join(" y ");

/** @param {Pick<Archivo, "juego" | "haz">} archivo */
export function armario(archivo) {
  const { juego } = archivo;
  const suyo = () => activo(juego());
  return {
    /** Si trae uno que no se desarma (ADR 0048). */
    fijo: () => seApuesta(juego(), suyo()),
    /** Por qué nada se mueve: hay una partida a medias. Vacío, todo se puede. */
    aMedias() {
      const { partida } = juego();
      return partida
        ? `Primero acaba con ${seLlaman(partida.rivales.map((r) => r.vecino))}`
        : "";
    },
    armado: () => armadoDe(juego(), suyo()),
    /** Cómo está cada pieza puesta; nada, si todo está sano.
     * @returns {Estados | undefined} */
    dano() {
      const estados = danoDe(juego(), suyo());
      return LUGARES.some((l) => estados[l]) ? estados : undefined;
    },
    /** De quién era cada ganada que trae. */
    sellos: () => sellosDe(juego(), suyo()),
    /** Se la pone. → si se pudo. @type {(lugar: Lugar, id: string) => boolean} */
    pon: (lugar, id) => archivo.haz((j) => pon(j, activo(j).id, lugar, id)).ok,
    /** Le deja la de siempre. @type {(lugar: Lugar) => boolean} */
    quita: (lugar) => archivo.haz((j) => quita(j, activo(j).id, lugar)).ok,
  };
}
/** @typedef {ReturnType<typeof armario>} Armario */
