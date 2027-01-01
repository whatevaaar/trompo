// La partida (ADR 0007): gana quien llega a dos rondas. El desgaste se queda
// de una ronda a otra; una pieza rota se cambia por un repuesto sano.
import { LUGARES } from "../piezas/catalogo.js";
import { GANA } from "../piezas/estados.js";
import { ROTA, sanas } from "./dano.js";
/** @import { Piezas } from "./dano.js" */
/** @import { Ronda } from "./ronda.js" */

export { GANA };

/**
 * @typedef {object} Partida
 * @property {[number, number]} marcador
 * @property {[Piezas, Piezas]} piezas
 * @property {number} abre   quién lanza primero: el que ganó la anterior,
 *   porque abrir es quedar de blanco
 * @property {number | null} gana
 */

/** @type {(abre: number) => Partida} */
export const partida = (abre) => ({
  marcador: [0, 0],
  piezas: [sanas(), sanas()],
  abre,
  gana: null,
});

/** Anota una ronda acabada. @type {(p: Partida, r: Ronda) => void} */
export function anota(p, r) {
  if (r.gana === null || p.gana !== null) return;
  p.marcador[r.gana]++;
  p.abre = r.gana;
  for (const piezas of p.piezas)
    for (const l of LUGARES) if (piezas[l] === ROTA) piezas[l] = 0;
  if (p.marcador[r.gana] === GANA) p.gana = r.gana;
}
