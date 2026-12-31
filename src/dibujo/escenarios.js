// Los lugares donde se juega: con qué se dibuja cada uno. Es puro aspecto; el
// piso, el bordo y los golpes son los mismos en todos (ADR 0022).
import { AZOTEA } from "./azotea.js";
import { CANCHA } from "./cancha.js";
import { CARPINTERIA } from "./carpinteria.js";
import { PATIO } from "./hogar.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Barda } from "./barda.js" */
/** @import { Puesta } from "./bulto.js" */
/** @import { PintaTelon } from "./telon.js" */
/** @import { Suelo } from "./terreno.js" */

/**
 * @typedef {object} Acabado
 * @property {Suelo} suelo
 * @property {string[]} borde  los colores del bordo, que se turnan
 * @property {string} surco  la raya que deja la punta
 * @property {Barda} barda  la pared de la portada
 * @property {PintaTelon} telon  lo que se ve al fondo de la mesa
 * @property {number} alcance  hasta dónde hay sombras en la mesa (cm)
 * @property {Puesta[]} mesa  utilería fuera del círculo
 * @property {Puesta[]} portada
 */
/** @type {Record<Escenario, Acabado>} */
export const ACABADOS = {
  patio: PATIO,
  carpinteria: CARPINTERIA,
  cancha: CANCHA,
  azotea: AZOTEA,
};
