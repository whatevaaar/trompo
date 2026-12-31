// Lo que se queda en este aparato. En modo privado puede no haber dónde: se
// juega igual, solo que no se recuerda.
import { escribe, lee } from "../piezas/ficha.js";
import { acomodo } from "./acomodo.js";
/** @import { Ficha } from "../piezas/ficha.js" */

const LLAVE = "trompo.mio";
const CAJA = "trompo.tesoros.1";

/** @type {() => Ficha | null} */
export function recuerda() {
  try {
    return lee(localStorage.getItem(LLAVE));
  } catch {
    return null;
  }
}
/** @type {(f: Ficha) => void} */
export function guarda(f) {
  try {
    localStorage.setItem(LLAVE, escribe(f));
  } catch {}
}
/** @type {() => number[]} */
export function recuerdaCaja() {
  try {
    return acomodo(localStorage.getItem(CAJA));
  } catch {
    return acomodo(null);
  }
}
/** → si se pudo guardar. @type {(orden: number[]) => boolean} */
export function guardaCaja(orden) {
  try {
    localStorage.setItem(CAJA, JSON.stringify(orden));
    return true;
  } catch {
    return false;
  }
}
