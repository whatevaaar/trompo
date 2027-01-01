// El esmalte de una pieza ganada (ADR 0032): franjas con los colores del trompo
// del que salió, en la cabeza y en la punta. El cuerpo ya trae su pintura.
import { papel, TINTA, TINTAS } from "../piezas/tintas.js";
import { lienzo, textura } from "./lienzo.js";
/** @import { Texture } from "three" */
/** @import { Pinta } from "../piezas/pinta.js" */

const LARGO = 256;
const ANCHO = 4;
// Hasta dónde llega cada franja, en partes del perfil: en la cabeza, del canto al
// centro; en la punta, de lo que pisa a la madera.
const CABEZA = [0.34, 0.38, 0.52, 0.56, 1];
const PUNTA = [0.34, 0.4, 0.74, 0.8, 1];

// Las combinaciones son contadas: se quedan, y las comparten todos.
/** @type {Map<string, Texture>} */
const hechas = new Map();
/** @type {(hasta: number[], colores: string[]) => Texture} */
function franjas(hasta, colores) {
  const clave = [...hasta, ...colores].join();
  const ya = hechas.get(clave);
  if (ya) return ya;
  const g = lienzo(ANCHO, LARGO);
  let desde = 0;
  hasta.forEach((h, i) => {
    g.fillStyle = colores[i];
    g.fillRect(0, LARGO * (1 - h), ANCHO, LARGO * (h - desde) + 1);
    desde = h;
  });
  const t = textura(g);
  t.userData.comun = true;
  hechas.set(clave, t);
  return t;
}
/** @type {(p: Pinta) => Texture} */
export const esmaltaCabeza = ({ colores: { base, filo, tapa } }) =>
  franjas(CABEZA, [TINTAS[base], TINTA, TINTAS[filo], TINTA, TINTAS[tapa]]);
/** @type {(p: Pinta) => Texture} */
export const esmaltaPunta = ({ colores: { base, filo } }) =>
  franjas(PUNTA, [papel.sombra, TINTA, TINTAS[base], TINTA, TINTAS[filo]]);
