// Las campañas, como datos (ADR 0038): una lista fija de pasos que se juegan en
// orden. Aquí no hay reglas; están en `src/partida/campana.js`. El id de una
// campaña se guarda en los teléfonos y su orden dice en qué paso va cada quien:
// no se cambian.
/** @import { Armado, Lugar } from "./catalogo.js" */
/** @import { Escenario } from "./escenarios.js" */

/**
 * @typedef {{ que: "pieza", lugar: Lugar, modelo: string }
 *   | { que: "pintura", cual: string }
 *   | DeTrompo} Premio
 *
 * @typedef {object} DeTrompo  un trompo completo, con sus tres piezas
 * @property {"trompo"} que
 * @property {string} nombre
 * @property {Armado} armado
 * @property {string} familia  cómo se ve (`familias.js`)
 * @property {string} modelo
 *
 * @typedef {object} Paso
 * @property {string[]} contra  los vecinos, por su clave: uno, o dos en una junta
 * @property {Escenario} donde
 * @property {"novato" | "aprendiz" | "experto"} nivel  qué tan bien juegan
 * @property {Premio} premio  lo que se gana al vencerlo
 *
 * @typedef {object} Campana
 * @property {string} nombre
 * @property {readonly Paso[]} pasos
 * @property {DeTrompo} doradas  lo que dan todas las estampas doradas, una sola vez
 */

/** @type {(lugar: Lugar, modelo: string) => Premio} */
const pieza = (lugar, modelo) => ({ que: "pieza", lugar, modelo });
/** @type {(cual: string) => Premio} */
const pintura = (cual) => ({ que: "pintura", cual });

/** Los niveles son provisionales: se vuelven a medir con `node tools/campana.js`.
 * @type {Record<string, Campana>} */
export const CAMPANAS = {
  cuadra: {
    nombre: "La cuadra",
    pasos: [
      {
        contra: ["chicharo"],
        donde: "patio",
        nivel: "novato",
        premio: pieza("cuerpo", "ancho"),
      },
      {
        contra: ["clavo"],
        donde: "carpinteria",
        nivel: "novato",
        premio: pieza("punta", "chata"),
      },
      {
        contra: ["cuete"],
        donde: "cancha",
        nivel: "novato",
        premio: pieza("cuerpo", "alto"),
      },
      {
        contra: ["paloma"],
        donde: "azotea",
        nivel: "novato",
        premio: pieza("cabeza", "domo"),
      },
      {
        contra: ["clavo", "paloma"],
        donde: "carpinteria",
        nivel: "novato",
        premio: pintura("turquesa"),
      },
      {
        contra: ["chispa"],
        donde: "cancha",
        nivel: "novato",
        premio: pieza("cabeza", "corona"),
      },
      {
        contra: ["aguja"],
        donde: "patio",
        nivel: "novato",
        premio: pieza("punta", "clavo"),
      },
      {
        contra: ["chispa", "seno"],
        donde: "cancha",
        nivel: "novato",
        premio: pintura("rosa"),
      },
      {
        contra: ["seno"],
        donde: "patio",
        nivel: "experto",
        premio: {
          que: "trompo",
          nombre: "La Seño",
          armado: { punta: "bola", cuerpo: "alto", cabeza: "plana" },
          familia: "merced",
          modelo: "bascula",
        },
      },
    ],
    doradas: {
      que: "trompo",
      nombre: "Canica 7",
      armado: { punta: "clavo", cuerpo: "ancho", cabeza: "corona" },
      familia: "atomicos",
      modelo: "canica-7",
    },
  },
};
/** En qué paso se le gana a ese vecino en duelo, y si no hay, -1: las juntas no dan
 * estampa. @type {(c: Campana, vecino: string) => number} */
export const dueloDe = ({ pasos }, vecino) =>
  pasos.findIndex(({ contra }) => contra.length === 1 && contra[0] === vecino);
/** Los que dan estampa, en orden. @type {(c: Campana) => string[]} */
export const conEstampa = ({ pasos }) => [
  ...new Set(pasos.flatMap(({ contra }) => (contra[1] ? [] : contra))),
];
/** La que se juega hoy. */
export const CUADRA = "cuadra";
/** De menos a más: los mismos de `MANOS`, que aquí no se pueden leer. */
export const NIVELES = ["novato", "aprendiz", "experto"];
/** Con cuántas rondas se gana un duelo está en `estados.js`; con cuántos puntos, una
 * junta. Es el mismo número de `PUNTOS`. */
export const PUNTOS_JUNTA = 3;
