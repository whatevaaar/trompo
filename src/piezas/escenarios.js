// Dónde se puede jugar. Con esta clave se guarda en la ficha y se pide por
// enlace: no se cambia. No toca la física (ADR 0022).
/** @typedef {"patio" | "carpinteria" | "cancha" | "azotea"} Escenario */

/** @type {Record<Escenario, { nombre: string, vamos: string }>} */
export const ESCENARIOS = {
  patio: { nombre: "Patio", vamos: "Al patio" },
  carpinteria: { nombre: "Carpintería", vamos: "A la carpintería" },
  cancha: { nombre: "Cancha", vamos: "A la cancha" },
  azotea: { nombre: "Azotea", vamos: "A la azotea" },
};
/** @type {(id: string | null | undefined) => id is Escenario} */
export const esEscenario = (id) => Object.hasOwn(ESCENARIOS, id ?? "");
