// Lo que se queda en este aparato. En modo privado puede no haber dónde: se
// juega igual, solo que no se recuerda.
import { escribe, lee } from "../piezas/ficha.js";
/** @import { Ficha } from "../piezas/ficha.js" */

const LLAVE = "trompo.mio";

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
