// Con quiénes te toca en la bolita (ADR 0035): tú contra dos vecinos, por lugar y
// por la clave de su maña. Son las que salen parejas en los tres niveles, medidas
// con `node tools/bolita.js parejas`. Donde no hay, la bolita no se ofrece.
/** @import { Escenario } from "../piezas/escenarios.js" */

/** @type {Record<Escenario, [string, string][]>} */
export const PAREJAS = {
  patio: [["chicharo", "seno"]],
  carpinteria: [
    ["clavo", "seno"],
    ["clavo", "paloma"],
  ],
  cancha: [
    ["chispa", "seno"],
    ["aguja", "seno"],
    ["cuete", "paloma"],
  ],
  // Quien embiste junto al vacío y falla se va solo, y nadie cobra: esconderse
  // todavía conviene.
  azotea: [],
};
