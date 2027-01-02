// Qué hace cada pieza, para decirlo en el taller (ADR 0037). Las cifras salen de
// rondas completas entre expertos, cambiando una sola pieza sobre el trompo común:
// `node tools/piezas.js datos` las mide y la compuerta revisa que sigan siendo
// ciertas.
import { CUERPOS } from "./catalogo.js";
/** @import { Lugar } from "./catalogo.js" */

/**
 * @typedef {object} Medida
 * @property {string} rotulo  como se lee
 * @property {string} unidad
 * @property {Record<string, number>} de  lo medido, por pieza
 *
 * @typedef {"mas" | "menos" | "medio"} Lleva  cómo queda junto a las otras dos
 * @typedef {object} Dicho
 * @property {string} dice
 * @property {Record<string, Lleva>} prueba  con qué medidas se comprueba
 */

/** Lo que cambia en cada lugar. La cabeza no cambia nada que se note.
 * @type {Record<Lugar, Record<string, Medida>>} */
export const MEDIDAS = {
  punta: {
    inclina: {
      rotulo: "Se ladea",
      unidad: "grados",
      de: { clavo: 26, bola: 19, chata: 15 },
    },
    camina: {
      rotulo: "Camina",
      unidad: "cm/s",
      de: { clavo: 22, bola: 25, chata: 32 },
    },
    cabecea: {
      rotulo: "Cabecea",
      unidad: "vueltas/s",
      de: { clavo: 0.81, bola: 0.89, chata: 1.44 },
    },
  },
  cuerpo: {
    sale: {
      rotulo: "Embiste a",
      unidad: "cm/s",
      de: { panzon: 181, alto: 240, ancho: 138 },
    },
    golpean: {
      rotulo: "Lo empujan a",
      unidad: "cm/s",
      de: { panzon: 94, alto: 115, ancho: 75 },
    },
    camina: {
      rotulo: "Camina",
      unidad: "cm/s",
      de: { panzon: 25, alto: 28, ancho: 22 },
    },
  },
  cabeza: {},
};
const ADORNO = { dice: "Es de adorno: juega igual que las otras.", prueba: {} };
/** Una frase por pieza, y las medidas que la sostienen.
 * @type {Record<Lugar, Record<string, Dicho>>} */
export const DICHOS = {
  punta: {
    clavo: {
      dice: "La que más se ladea y la que menos camina.",
      prueba: { camina: "menos", inclina: "mas" },
    },
    bola: {
      dice: "Ni muy derecha ni muy chueca: va en medio.",
      prueba: { camina: "medio", inclina: "medio" },
    },
    chata: {
      dice: "La más derechita y la que más se pasea.",
      prueba: { camina: "mas", inclina: "menos" },
    },
  },
  cuerpo: {
    panzon: {
      dice: "Ni ligero ni pesado: va en medio.",
      prueba: { sale: "medio", golpean: "medio" },
    },
    alto: {
      dice: "Ligero: embiste más rápido, pero lo avientan más.",
      prueba: { sale: "mas", golpean: "mas" },
    },
    ancho: {
      dice: "Pesado: lo mueven menos, pero embiste más lento.",
      prueba: { sale: "menos", golpean: "menos" },
    },
  },
  cabeza: { domo: ADORNO, plana: ADORNO, corona: ADORNO },
};

/** Las medidas de una pieza para ponerlas junto a las de su lugar: 1 es la que más
 * tiene. Vacío, si no cambia nada.
 * @type {(lugar: Lugar, modelo: string) => { id: string, rotulo: string, parte: number }[]} */
export const medidasDe = (lugar, modelo) =>
  Object.entries(MEDIDAS[lugar]).map(([id, { rotulo, de }]) => ({
    id,
    rotulo,
    parte: de[modelo] / Math.max(...Object.values(de)),
  }));
/** Lo que dice de una pieza. @type {(lugar: Lugar, modelo: string) => string} */
export const diceDe = (lugar, modelo) => DICHOS[lugar][modelo].dice;
/** Junto al panzón: -1, más ligero; 1, más pesado. En la Azotea lo ligero sale volando.
 * @type {(cuerpo: string) => number} */
export const pesa = (cuerpo) =>
  Math.sign(CUERPOS[cuerpo].masa - CUERPOS.panzon.masa);
