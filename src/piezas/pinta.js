// La pinta: cómo se ve un trompo (ADR 0010). Sale de su semilla y nunca toca
// la física: dos trompos con las mismas piezas juegan igual y se ven distintos.
import { azar, rango, una } from "../base/rng.js";
import { MADERA } from "./tintas.js";
/** @import { Lugar } from "./catalogo.js" */
/** @import { TINTAS } from "./tintas.js" */

/** @typedef {keyof typeof TINTAS} Tinta */
/** @typedef {"rotulo" | "manuscrita" | "bloque" | "gorda"} Letra */
/** @typedef {"estrella" | "flor" | "ojo" | "rayo" | "sol"} Adorno */
/** @typedef {"gajos" | "picos" | "aros" | "espiral"} Cono */
/** @typedef {{ base: Tinta, cara: Tinta, filo: Tinta, tapa: Tinta }} Colores */
/**
 * @typedef {object} Pinta
 * @property {number} semilla
 * @property {string} nombre    rotulado en la panza: siempre se lee
 * @property {Letra} letra
 * @property {Colores} colores  pintura, letra, filetes y cabeza
 * @property {Adorno} adorno    entre un nombre y el otro
 * @property {Cono | null} cono  el dibujo sobre la madera, donde va la cuerda
 * @property {string} madera
 * @property {number} raspones
 * @property {string} [palo]     la madera que asoma en los raspones; si no dice,
 *   la misma
 * @property {Partial<Record<Lugar, Pinta>>} [de]  de qué trompo salió cada pieza
 *   ganada que trae
 */

/** Lo más que cabe en la panza (letras). */
export const LARGO = 12;
export const NOMBRES = [
  "El Grillo",
  "La Zurda",
  "Chamuco",
  "Doña Mari",
  "Don Chon",
  "Relámpago",
  "Tlacuache",
  "Canelo",
  "La Chata",
  "Pinole",
  "Cacahuate",
  "La Bruja",
  "El Catrín",
  "Mazapán",
  "La Comadre",
  "Huarache",
  "Tepache",
  "La Brava",
  "Pelusa",
  "Trueno",
  "El Gallo",
  "Ajolote",
  "Jicote",
  "Cascabel",
  "Torito",
  "Merengue",
  "La Tía Lola",
  "Chilaquil",
  "El Ñoño",
  "Remolino",
];
/** Se escogen a mano para que el nombre resalte. @type {Colores[]} */
export const COLORES = [
  { base: "rojo", cara: "papel", filo: "oro", tapa: "oro" },
  { base: "rojo", cara: "oro", filo: "papel", tapa: "azul" },
  { base: "azul", cara: "oro", filo: "papel", tapa: "rojo" },
  { base: "azul", cara: "papel", filo: "rojo", tapa: "oro" },
  { base: "azul", cara: "papel", filo: "oro", tapa: "papel" },
  { base: "oro", cara: "papel", filo: "rojo", tapa: "azul" },
  { base: "oro", cara: "rojo", filo: "papel", tapa: "rojo" },
  { base: "papel", cara: "rojo", filo: "azul", tapa: "rojo" },
  { base: "papel", cara: "oro", filo: "rojo", tapa: "azul" },
];
/** @type {Letra[]} */
export const LETRAS = ["rotulo", "manuscrita", "bloque", "gorda"];
/** @type {Adorno[]} */
export const ADORNOS = ["estrella", "flor", "ojo", "rayo", "sol"];
/** @type {Cono[]} */
export const CONOS = ["gajos", "picos", "aros", "espiral"];
/** Por su clave en `MADERA`: así se guardan. @type {(keyof typeof MADERA)[]} */
export const MADERAS = ["media", "tostada", "clara"];
const RASPONES = [24, 64];

/** @type {(semilla: number) => Pinta} */
export function pinta(semilla) {
  const r = azar(semilla);
  return {
    semilla,
    nombre: una(r, NOMBRES),
    letra: una(r, LETRAS),
    colores: una(r, COLORES),
    adorno: una(r, ADORNOS),
    cono: una(r, CONOS),
    madera: MADERA[una(r, MADERAS)],
    raspones: Math.round(rango(r, RASPONES)),
  };
}
/** La de un rival: ni tu color ni tu nombre, para que no se confundan.
 * @type {(mia: Pinta, semilla: () => number) => Pinta} */
export function contraria(mia, semilla) {
  let suya = pinta(semilla());
  while (suya.colores.base === mia.colores.base || suya.nombre === mia.nombre)
    suya = pinta(semilla());
  return suya;
}
// Las dos claras se parecen: en una mesa de tres va una sola.
/** @type {Tinta[]} */
const OSCURAS = ["rojo", "azul"];
/** @type {Tinta[]} */
const CLARAS = ["oro", "papel"];
/** Las de dos vecinos: los tres colores distintos, también para quien confunde el
 * rojo con el verde o el azul con el amarillo (ADR 0036).
 * @type {(mia: Pinta, semilla: () => number) => [Pinta, Pinta]} */
export function contrarias(mia, semilla) {
  const { base } = mia.colores;
  const r = azar(semilla());
  const faltan = OSCURAS.filter((c) => c !== base);
  // Contra uno oscuro: el otro oscuro y una clara. Contra uno claro, los dos.
  const bases = [...faltan, una(r, CLARAS)].slice(0, 2);
  const [a, b] = r() < 1 / 2 ? bases : bases.reverse();
  /** @type {(de: Tinta) => Pinta} */
  const de = (base) => ({
    ...pinta(semilla()),
    colores: una(
      r,
      COLORES.filter((c) => c.base === base),
    ),
  });
  return [de(a), de(b)];
}
/** Tu pinta con lo ganado que traes puesto (ADR 0032): cada pieza se ve como el
 * trompo del que salió, y el nombre sigue siendo el tuyo. El cono va con la punta,
 * como sus grietas. @type {(mia: Pinta, de: Partial<Record<Lugar, Pinta>>) => Pinta} */
export function conTrofeos(mia, de) {
  const { punta = mia, cuerpo = mia, cabeza = mia } = de;
  if (!Object.keys(de).length) return mia;
  return {
    ...mia,
    // Los tres que tocan al nombre van juntos, como se escogieron a mano.
    colores: { ...cuerpo.colores, tapa: cabeza.colores.tapa },
    adorno: cuerpo.adorno,
    raspones: cuerpo.raspones,
    palo: cuerpo.madera,
    cono: punta.cono,
    madera: punta.madera,
    de,
  };
}
