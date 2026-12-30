// La ficha: lo que hace que un trompo sea el tuyo de un día a otro (ADR 0013).
import { CABEZAS, CUERPOS, PUNTAS } from "./catalogo.js";
import { LARGO } from "./pinta.js";

/**
 * @typedef {object} Ficha
 * @property {number} semilla  de su pinta
 * @property {string} nombre   el que le pusiste; vacío, el de su pinta
 * @property {Record<string, string>} elige  lo escogido en el taller
 */

const VERSION = 1;
// Lo que tienen dibujado las cuatro letras de los trompos.
const NO_VALE = /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 '.¡!¿?-]/g;
const CATALOGO = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };

/** Un nombre que se puede rotular. @type {(n: string) => string} */
export const limpia = (n) =>
  n
    .normalize("NFC")
    .replace(NO_VALE, "")
    .replace(/ +/g, " ")
    .trim()
    .slice(0, LARGO)
    .trim();

/** @type {(f: Ficha) => string} */
export const escribe = (f) => JSON.stringify({ v: VERSION, ...f });

/** Lee lo guardado. Si no se entiende, null; si le sobra una pieza que ya no
 * existe, se la quita. @type {(texto: string | null) => Ficha | null} */
export function lee(texto) {
  try {
    const f = JSON.parse(texto ?? "");
    if (f?.v !== VERSION || !Number.isSafeInteger(f.semilla)) return null;
    const elige = Object.fromEntries(
      Object.entries(f.elige ?? {}).filter(
        ([k, id]) =>
          typeof id === "string" &&
          Object.hasOwn(/** @type {any} */ (CATALOGO)[k] ?? { [id]: 1 }, id),
      ),
    );
    return { semilla: f.semilla, nombre: limpia(String(f.nombre)), elige };
  } catch {
    return null;
  }
}
