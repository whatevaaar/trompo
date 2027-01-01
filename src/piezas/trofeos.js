// Cómo se ve una pieza ganada (ADR 0032): como el trompo de quien la traía. Es
// pura apariencia (ADR 0010).
import { LUGARES } from "./catalogo.js";
import { puestas } from "./coleccion.js";
import { pinta } from "./pinta.js";
/** @import { Lugar } from "./catalogo.js" */
/** @import { Coleccion, Ejemplar } from "./coleccion.js" */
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
/** Las pintas de las ganadas que traes puestas.
 * @type {(c: Coleccion) => Partial<Record<Lugar, Pinta>>} */
export const pintasPuestas = (c) =>
  Object.fromEntries(
    puestas(c).flatMap((e, i) => (e.inicial ? [] : [[LUGARES[i], pintaDe(e)]])),
  );

/**
 * @typedef {object} Banca  la dañada que se escogió, y con qué se repara
 * @property {Ejemplar} pieza
 * @property {number} piden  cuántas cuesta
 * @property {Ejemplar[]} sirven  con cuáles se puede pagar
 * @property {string[]} van  las que ya escogiste para pagar
 * @property {boolean} alcanza
 *
 * @typedef {object} Cajon  lo que se ve en Tu trompo
 * @property {Record<Lugar, string>} puestas  por su valor: el modelo de la
 *   inicial o el número de la ganada
 * @property {Ejemplar[]} ganadas
 * @property {Banca | null} banca
 * @property {boolean} paga  si se está escogiendo con qué
 * @property {string} dice   lo que hay que saber, en pocas palabras
 */
/**
 * @typedef {object} Devis  jugar de a devis (ADR 0034)
 * @property {boolean} hay    si se ofrece
 * @property {string} falta   por qué no se puede; vacío, si se puede
 * @property {string} espera  con quién hay una reta pendiente; vacío, si no hay
 * @property {boolean} dano   si trae puesto algo dañado
 */
/**
 * @typedef {object} Bolita  jugar contra dos (ADR 0036)
 * @property {boolean} hay   si se ofrece
 * @property {string} falta  por qué no se puede en este lugar; vacío, si se puede
 */
/** Con qué se distingue de las demás de su lugar.
 * @type {(e: Ejemplar) => string} */
export const valorDe = (e) => (e.inicial ? e.modelo : e.id);
