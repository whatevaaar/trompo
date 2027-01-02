// Cómo se lee cada pieza y cada parte del trompo.
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */

/** @type {Record<string, string>} */
const SE_LEE = { panzon: "panzón" };
/** Una pieza, como se lee. @type {(modelo: string) => string} */
export const comoSeLee = (modelo) => SE_LEE[modelo] ?? modelo;
/** En el orden en que van en el trompo, de arriba abajo.
 * @type {{ id: Lugar, rotulo: string }[]} */
export const PARTES = [
  { id: "cabeza", rotulo: "Cabeza" },
  { id: "cuerpo", rotulo: "Cuerpo" },
  { id: "punta", rotulo: "Punta" },
];
/** Las de un trompo. @type {(a: Armado) => string} */
export const comoSeLeen = (a) =>
  [a.punta, a.cuerpo, a.cabeza].map(comoSeLee).join(" · ");
