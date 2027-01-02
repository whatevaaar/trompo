// El trompo de cada vecino (ADR 0047): hay uno de cada uno, hace algo que ningún otro
// hace y es lo que se apuesta. Se gana completo, no se desarma y, si lo pierdes, no
// regresa.
/** @import { Armado } from "./catalogo.js" */

/**
 * @typedef {object} Unico
 * @property {string} nombre
 * @property {string} familia  cómo se ve (`familias.js`)
 * @property {string} modelo
 * @property {Armado} armado
 * @property {boolean} regala  te lo da con solo ganarle, sin que arriesgues otro: es
 *   el primero que tienes para apostar
 */
/** Los que ya tienen el suyo. Los demás llegan después. @type {Record<string, Unico>} */
export const UNICOS = {
  chicharo: {
    nombre: "El Grillo",
    familia: "atomicos",
    modelo: "grillo",
    armado: { punta: "grillo", cuerpo: "grillo", cabeza: "domo" },
    regala: true,
  },
  clavo: {
    nombre: "El Yunque",
    familia: "merced",
    modelo: "yunque",
    armado: { punta: "yunque", cuerpo: "yunque", cabeza: "plana" },
    regala: false,
  },
};
/** @type {(vecino: string) => Unico | null} */
export const unicoDe = (vecino) =>
  Object.hasOwn(UNICOS, vecino) ? UNICOS[vecino] : null;
