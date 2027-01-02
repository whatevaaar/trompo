// Las piezas de tu trompo (ADR 0032 y 0039): qué traes puesto, cómo está y por qué algo
// no se puede. Todo sale del juego guardado, que se vuelve a leer antes de cada acción.
import { LUGARES } from "../piezas/catalogo.js";
import { ROTA } from "../piezas/estados.js";
import {
  activo,
  armadoDe,
  danoDe,
  dondeAnda,
  pon,
  puestas,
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
    /** Se la pone. Si la trae otro de tus trompos, se la pasa, y aquél se queda con la
     * de siempre. → si se pudo. @type {(lugar: Lugar, id: string) => boolean} */
    pon(lugar, id) {
      return archivo.haz((j) => {
        const { id: mio } = activo(j);
        const otro = dondeAnda(j, id);
        const libre = otro && otro.id !== mio ? quita(j, otro.id, lugar) : null;
        if (libre && !libre.ok) return libre;
        return pon(libre ? libre.juego : j, mio, lugar, id);
      }).ok;
    },
    /** Le deja la de siempre. @type {(lugar: Lugar) => boolean} */
    quita: (lugar) => archivo.haz((j) => quita(j, activo(j).id, lugar)).ok,
    /** Si trae algo que apostar, o lo tiene guardado. */
    conQueApostar: () => ({
      puesta: puestas(juego(), suyo()).some(seApuesta),
      hay: juego().ganadas.some((e) => seApuesta(e) && e.estado !== ROTA),
    }),
  };
}
/** @typedef {ReturnType<typeof armario>} Armario */
