// Cómo se ve una pieza ganada (ADR 0032): como el trompo de quien la traía. Es
// pura apariencia (ADR 0010).
import { pinta } from "./pinta.js";
/** @import { Ejemplar } from "./coleccion.js" */
/** @import { Pinta } from "./pinta.js" */

/** Cómo se llama cada vecino, por el id que guarda el origen de una pieza.
 * @type {Record<string, string>} */
export const VECINOS = {
  clavo: "Don Clavo",
  chicharo: "Chícharo",
  paloma: "Paloma",
  cuete: "El Cuete",
  chispa: "Chispa",
  aguja: "Doña Aguja",
  seno: "La Seño",
};
/** De quién era, si se sabe. @type {(e: Ejemplar) => string | undefined} */
export const vecinoDe = ({ origen }) =>
  origen && Object.hasOwn(VECINOS, origen.vecino)
    ? VECINOS[origen.vecino]
    : undefined;

/** La pinta de la que salió. Si se perdió su origen, una fija por su número:
 * siempre se ve igual. @type {(e: Ejemplar) => Pinta} */
export function pintaDe(e) {
  const suya = pinta(e.origen?.semilla ?? Number(e.id.slice(1)));
  return { ...suya, nombre: vecinoDe(e) ?? suya.nombre };
}
/** Con qué se distingue de las demás de su lugar.
 * @type {(e: Ejemplar) => string} */
export const valorDe = (e) => (e.inicial ? e.modelo : e.id);
