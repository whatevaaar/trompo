// La partida rápida (ADR 0038): contra uno o dos, donde quieras y a la dificultad que
// quieras. Todos entran sanos, y nada se gana, se pierde ni se daña: por eso aquí no
// se toca el juego guardado.
import { ESCENARIOS } from "../piezas/escenarios.js";
import { lista } from "../base/num.js";
import { MANOS } from "./manos.js";
import { PAREJAS } from "./parejas.js";
import { sanas } from "./dano.js";
/** @import { Estados } from "../piezas/coleccion.js" */
/** @import { Rapida } from "../piezas/juego.js" */

/** Contra cuántos se puede. */
export const ENEMIGOS = [1, 2];

/** @typedef {"enemigos-invalidos" | "nivel-invalido" | "lugar-invalido" | "sin-pareja"} NoJuega */

/** Por qué no se puede jugar así; nada, si se puede. `sin-pareja`: en ese lugar no
 * hay dos vecinos que salgan parejos, y solo es de a uno.
 * @type {(r: Rapida) => NoJuega | null} */
export function estorba({ enemigos, nivel, donde }) {
  if (!ENEMIGOS.includes(enemigos)) return "enemigos-invalidos";
  if (!Object.hasOwn(MANOS, nivel)) return "nivel-invalido";
  if (!Object.hasOwn(ESCENARIOS, donde)) return "lugar-invalido";
  return enemigos > 1 && !PAREJAS[donde].length ? "sin-pareja" : null;
}
/** Con qué entra cada quien, primero tú. Lo que traigas dañado juega como nuevo, pero
 * sigue dañado en tu caja. @type {(r: Rapida) => Estados[]} */
export const entranSanos = ({ enemigos }) => lista(enemigos + 1, sanas);
