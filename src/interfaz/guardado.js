// Los avisos y las mañas que se quedan en este aparato: lo que ya sabes hacer y lo
// que apagaste. El juego se guarda en `archivo.js`. En modo privado puede no haber
// dónde: se juega igual, solo que no se recuerda.
import { sabidas } from "./pistas.js";
/** @import { Sabidas } from "./pistas.js" */

const PISTAS = "trompo.pistas";
const VECES = "trompo.tesoros.veces";
const MUDO = "trompo.mudo";
const QUIETO = "trompo.quieto";
const RASPA = "trompo.raspa";
const INVITADO = "trompo.invitado";
const CAMPANA = "trompo.cuadra";
const APERTURA = "trompo.apertura";
const CIERRA = "trompo.tesoros.cierra";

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
/** Si, a quien ya jugaba, ya se le dijo qué cambió con la campaña (ADR 0041). */
export const sabeDeLaCuadra = seQueda(CAMPANA);
/** Si ya le llegó la caja de su abuelo (ADR 0044). */
export const yaLlego = seQueda(APERTURA);
/** Si ya se le invitó a instalar. */
export const invitado = seQueda(INVITADO);
