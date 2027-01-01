// Lo que se queda en este aparato. En modo privado puede no haber dónde: se
// juega igual, solo que no se recuerda.
import {
  escribe as escribeColeccion,
  esFutura,
  lee as leeColeccion,
} from "../piezas/cofre.js";
import { escribe, lee } from "../piezas/ficha.js";
import { acomodo } from "./acomodo.js";
import { sabidas } from "./pistas.js";
/** @import { Lectura } from "../piezas/cofre.js" */
/** @import { Coleccion } from "../piezas/coleccion.js" */
/** @import { Ficha } from "../piezas/ficha.js" */
/** @import { Sabidas } from "./pistas.js" */

const LLAVE = "trompo.mio";
const CAJA = "trompo.tesoros.1";
const COLECCION = "trompo.coleccion";
const PISTAS = "trompo.pistas";
const VECES = "trompo.tesoros.veces";
const MUDO = "trompo.mudo";
const QUIETO = "trompo.quieto";
const RASPA = "trompo.raspa";
const INVITADO = "trompo.invitado";
const CAJON = "trompo.cajon";
const CIERRA = "trompo.tesoros.cierra";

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
/** Cuántas veces se ha abierto la caja, contando esta. @type {() => number} */
export function vecesEnCaja() {
  try {
    const n = Number(localStorage.getItem(VECES)) + 1;
    localStorage.setItem(VECES, String(n));
    return n;
  } catch {
    return 1;
  }
}
/** Si ya cerró la caja con la mano alguna vez. @type {() => boolean} */
export function sabeCerrar() {
  try {
    return !!localStorage.getItem(CIERRA);
  } catch {
    return false;
  }
}
export function aprendeACerrar() {
  try {
    localStorage.setItem(CIERRA, "1");
  } catch {}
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
/** La colección (ADR 0031). La primera vez trae puesto lo del taller. Hay que
 * leerla antes de cada acción: otra pestaña pudo cambiarla.
 * @type {() => Lectura} */
export function recuerdaColeccion() {
  const puesto = recuerda()?.elige;
  try {
    return leeColeccion(localStorage.getItem(COLECCION), puesto);
  } catch {
    return leeColeccion(null, puesto);
  }
}
/** → si se pudo guardar. Lo de una versión más nueva no se pisa.
 * @type {(c: Coleccion) => boolean} */
export function guardaColeccion(c) {
  try {
    if (esFutura(localStorage.getItem(COLECCION))) return false;
    localStorage.setItem(COLECCION, escribeColeccion(c));
    return true;
  } catch {
    return false;
  }
}
/** Los gestos que ya le salen. @type {() => Sabidas} */
export function recuerdaPistas() {
  try {
    return sabidas(localStorage.getItem(PISTAS));
  } catch {
    return sabidas(null);
  }
}
/** @type {(s: Sabidas) => void} */
export function guardaPistas(s) {
  try {
    localStorage.setItem(PISTAS, JSON.stringify(s));
  } catch {}
}
/** Un sí o no que se queda. @type {(llave: string) => { recuerda: () => boolean, guarda: (si: boolean) => void }} */
const seQueda = (llave) => ({
  recuerda() {
    try {
      return localStorage.getItem(llave) === "1";
    } catch {
      return false;
    }
  },
  guarda(si) {
    try {
      if (si) localStorage.setItem(llave, "1");
      else localStorage.removeItem(llave);
    } catch {}
  },
});
/** El sonido y la vibración, si los apagó. */
export const mudo = seQueda(MUDO);
export const quieto = seQueda(QUIETO);
/** Si ya raspó el cerillo con el dedo alguna vez. */
export const sabeRaspar = seQueda(RASPA);
/** Si ya se le señaló dónde quedan sus piezas ganadas (ADR 0034). */
export const sabeDelCajon = seQueda(CAJON);
/** Si ya se le invitó a instalar. */
export const invitado = seQueda(INVITADO);
