// Quién sale en cada lugar. No consume azar. Con el vecino viene su maña, que se
// pone sobre la mano escogida en el menú (ADR 0029).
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
/** El de esa maña. @type {(mana?: string) => Ficha | undefined} */
export const conocido = (mana) =>
  Object.values(elenco)
    .flat()
    .find((f) => f.mana === mana);
/** Se turnan: cada partida en un lugar, el que sigue. */
export function reparto() {
  const turnos = { patio: 0, carpinteria: 0, cancha: 0, azotea: 0 };
  /** @type {(lugar: Escenario) => Ficha} */
  return (lugar) => {
    const suyos = elenco[lugar];
    return suyos[turnos[lugar]++ % suyos.length];
  };
}
