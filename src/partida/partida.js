// La partida: de dos, gana quien llega a dos rondas (ADR 0007); de más, a tres
// puntos (ADR 0035). El desgaste se queda de una ronda a otra; una pieza rota se
// cambia por un repuesto sano.
import { lista } from "../base/num.js";
import { LUGARES } from "../piezas/catalogo.js";
import { GANA } from "../piezas/estados.js";
import { ROTA, sanas } from "./dano.js";
/** @import { Piezas } from "./dano.js" */
/** @import { Ronda } from "./ronda.js" */

export { GANA };

/**
 * @typedef {object} PartidaDe  de los que sean (ADR 0035)
 * @property {number[]} marcador  rondas o, con más de dos, puntos
 * @property {Piezas[]} piezas
 * @property {number} abre   quién lanza primero: el que ganó la anterior,
 *   porque abrir es quedar de blanco. Los demás siguen en orden (`turnos`)
 * @property {number | null} gana
 *
 * @typedef {PartidaDe & { marcador: [number, number], piezas: [Piezas, Piezas] }} Partida
 */

/** Una partida de n lados. @type {(n: number, abre: number) => PartidaDe} */
export const partidaDe = (n, abre) => ({
  marcador: lista(n, () => 0),
  piezas: lista(n, sanas),
  abre,
  gana: null,
});
/** La de dos. @type {(abre: number) => Partida} */
export const partida = (abre) => /** @type {Partida} */ (partidaDe(2, abre));

/** Anota una ronda acabada. @type {(p: PartidaDe, r: Ronda) => void} */
export function anota(p, r) {
  if (r.gana === null || p.gana !== null) return;
  const puntos = p.marcador.length > 2;
  if (puntos) p.marcador = [...r.marcador];
  else p.marcador[r.gana]++;
  p.abre = r.gana;
  for (const piezas of p.piezas)
    for (const l of LUGARES) if (piezas[l] === ROTA) piezas[l] = 0;
  if (puntos) p.gana = r.campeon;
  else if (p.marcador[r.gana] === GANA) p.gana = r.gana;
}
