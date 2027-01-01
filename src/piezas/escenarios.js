// Dónde se puede jugar. Con esta clave se guarda en la ficha y se pide por
// enlace: no se cambia. Solo `barranco` y `montones` tocan
// la física (ADR 0022, 0026 y 0033).
/** @typedef {"patio" | "carpinteria" | "cancha" | "azotea"} Escenario */

/**
 * @typedef {object} Donde
 * @property {string} nombre
 * @property {string} vamos
 * @property {boolean} [barranco]  se acaba el piso, y caerse pierde la ronda
 * @property {boolean} [montones]  hay montículos en el ruedo
 * @property {string} [aviso]  lo que conviene saber antes de escogerlo
 */
/** @type {Record<Escenario, Donde>} */
export const ESCENARIOS = {
  patio: { nombre: "Patio", vamos: "Al patio" },
  carpinteria: {
    nombre: "Carpintería",
    vamos: "A la carpintería",
    montones: true,
    aviso: "Con montones: la subida frena",
  },
  cancha: { nombre: "Cancha", vamos: "A la cancha" },
  azotea: {
    nombre: "Azotea",
    vamos: "A la azotea",
    barranco: true,
    aviso: "Sin bordo: si te caes, pierdes",
  },
};
