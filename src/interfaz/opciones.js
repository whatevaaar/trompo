// Las piezas de siempre como opciones del taller (ADR 0025), y cómo se lee cada una.
import { CABEZAS, CUERPOS, PUNTAS } from "../piezas/catalogo.js";
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */

/** @type {Record<string, string>} */
const SE_LEE = { panzon: "panzón" };
/** Una pieza, como se lee. @type {(modelo: string) => string} */
export const comoSeLee = (modelo) => SE_LEE[modelo] ?? modelo;
/** En el orden en que van en el trompo, de arriba abajo.
 * @type {{ id: Lugar, rotulo: string, opciones: string[] }[]} */
export const GRUPOS = [
  { id: "cabeza", rotulo: "Cabeza", opciones: Object.keys(CABEZAS) },
  { id: "cuerpo", rotulo: "Cuerpo", opciones: Object.keys(CUERPOS) },
  { id: "punta", rotulo: "Punta", opciones: Object.keys(PUNTAS) },
];
/** Las de un trompo. @type {(a: Armado) => string} */
export const comoSeLeen = (a) =>
  [a.punta, a.cuerpo, a.cabeza].map(comoSeLee).join(" · ");
