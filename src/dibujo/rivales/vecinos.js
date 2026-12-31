// La rotación es visual. No consume azar de la partida ni cambia la mano elegida.
import { clavo } from "./clavo.js";
import { chicharo, paloma, cuete } from "./chamacos.js";
import { aguja, chispa, seno } from "./mayores.js";
/** @import { Ficha } from "./busto.js" */
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @type {Record<Escenario, Ficha[]>} */
export const elenco = {
  patio: [chicharo, aguja],
  carpinteria: [clavo],
  cancha: [chispa, cuete, seno],
  azotea: [paloma],
};
/** Se turnan: cada partida en un lugar, el que sigue. */
export function reparto() {
  const turnos = { patio: 0, carpinteria: 0, cancha: 0, azotea: 0 };
  /** @type {(lugar: Escenario) => Ficha} */
  return (lugar) => {
    const suyos = elenco[lugar];
    return suyos[turnos[lugar]++ % suyos.length];
  };
}
