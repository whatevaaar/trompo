// Los lugares donde se juega: con qué se dibuja cada uno. Es puro aspecto; el
// relieve lo pone la física (ADR 0022 y 0026).
import { AZOTEA } from "./azotea.js";
import { CANCHA } from "./cancha.js";
import { CARPINTERIA } from "./carpinteria.js";
import { PATIO } from "./hogar.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Puesta } from "./bulto.js" */
/** @import { PintaMonton } from "./montones.js" */
/** @import { PintaTelon } from "./telon.js" */
/** @import { Vacio } from "./vacio.js" */
/** @import { Suelo } from "./terreno.js" */

/**
 * @typedef {object} Acabado
 * @property {Suelo} suelo
 * @property {string[]} [borde]  los colores del bordo, que se turnan
 * @property {Vacio} [vacio]  o, donde se acaba el piso, cómo se ven sus lados
 * @property {PintaMonton} [monton]  cómo se pinta cada uno, donde los hay
 * @property {string} surco  la raya que deja la punta
 * @property {PintaTelon} telon  lo que se ve al fondo de la mesa
 * @property {number} alcance  hasta dónde hay sombras en la mesa (cm)
 * @property {Puesta[]} mesa  utilería fuera del círculo
 * @property {Puesta[]} portada  lo que se ve en el menú si está acostado
 */
/** @type {Record<Escenario, Acabado>} */
export const ACABADOS = {
  patio: PATIO,
  carpinteria: CARPINTERIA,
  cancha: CANCHA,
  azotea: AZOTEA,
};
