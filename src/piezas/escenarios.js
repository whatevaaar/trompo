// Dónde se puede jugar. Con esta clave se guarda en la ficha y se pide por
// enlace: no se cambia. Solo `barranco` toca la física (ADR 0022 y 0026).
/** @typedef {"patio" | "carpinteria" | "cancha" | "azotea"} Escenario */

/**
 * @typedef {object} Donde
 * @property {string} nombre
 * @property {string} vamos
 * @property {boolean} [barranco]  se acaba el piso, y caerse pierde la ronda
 * @property {string} [aviso]  lo que conviene saber antes de escogerlo
 */
/** @type {Record<Escenario, Donde>} */
export const ESCENARIOS = {
  patio: { nombre: "Patio", vamos: "Al patio" },
  carpinteria: { nombre: "Carpintería", vamos: "A la carpintería" },
  cancha: { nombre: "Cancha", vamos: "A la cancha" },
  azotea: {
    nombre: "Azotea",
    vamos: "A la azotea",
    barranco: true,
    aviso: "Sin bordo: si te caes, pierdes",
  },
};
/** @type {(id: string | null | undefined) => id is Escenario} */
export const esEscenario = (id) => Object.hasOwn(ESCENARIOS, id ?? "");
