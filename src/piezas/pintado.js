// La pinta guardada por campos (ADR 0039): con qué se puede pintar un trompo, qué
// hay que ganar antes y qué combinaciones dejan leer el nombre. Lo que se guarda
// ya no depende del orden de las listas de `pinta.js`.
import { limpia } from "./ficha.js";
import { ADORNOS, CONOS, LETRAS, MADERAS, pinta } from "./pinta.js";
import { MADERA, TINTA, TINTAS, contraste } from "./tintas.js";
/** @import { Adorno, Colores, Cono, Letra, Pinta, Tinta } from "./pinta.js" */

/**
 * @typedef {object} Guardada  todo lo que hace falta para dibujarlo igual siempre
 * @property {number} semilla  de sus raspones, su veta y sus grietas
 * @property {string} nombre   el que trae de suyo, si tú no le pones otro
 * @property {Letra} letra
 * @property {Colores} colores
 * @property {Adorno} adorno
 * @property {Cono} cono
 * @property {keyof typeof MADERA} madera  por su clave, no por su color
 * @property {number} raspones
 *
 * @typedef {"base" | "cara" | "filo" | "tapa" | "letra" | "adorno" | "cono" | "madera"} Campo
 * @typedef {{ id: string, pide?: string }} Opcion  `pide`: la pintura que hay que
 *   haber ganado; si no dice, está desde el principio
 * @typedef {Partial<Record<Campo, string>>} Cambios
 * @typedef {"opcion-invalida" | "falta-ganarla" | "no-se-lee"} NoPinta
 */

/** Las pinturas que se ganan: cada una abre su tinta en los cuatro colores. Su
 * clave se guarda: no se cambia. */
export const PINTURAS = ["turquesa", "rosa"];

/** @type {(ids: readonly string[]) => Opcion[]} */
const deBase = (ids) => ids.map((id) => ({ id }));
const tintas = [
  ...deBase(["rojo", "azul", "oro", "papel"]),
  ...PINTURAS.map((id) => ({ id, pide: id })),
];
/** Lo que se puede escoger en cada campo. @type {Record<Campo, readonly Opcion[]>} */
export const OPCIONES = {
  base: tintas,
  cara: tintas,
  filo: tintas,
  tapa: tintas,
  letra: deBase(LETRAS),
  adorno: deBase(ADORNOS),
  cono: deBase(CONOS),
  madera: deBase(MADERAS),
};
const CAMPOS = /** @type {Campo[]} */ (Object.keys(OPCIONES));
/** @type {(campo: Campo, id: unknown) => Opcion | undefined} */
const opcion = (campo, id) => OPCIONES[campo].find((o) => o.id === id);

/** Las que ya tienes de un campo. @type {(campo: Campo, ganadas: readonly string[]) => Opcion[]} */
export const abiertas = (campo, ganadas) =>
  OPCIONES[campo].filter(({ pide }) => !pide || ganadas.includes(pide));

// Cuánto tiene que resaltar la letra de su fondo; o una de las dos, del contorno de
// tinta que la rodea.
const LEE = { fondo: 3, contorno: 6 };
/** Si con esos colores el nombre se lee. La tapa no lo toca: puede ser cualquiera.
 * @type {(c: Pick<Colores, "base" | "cara" | "filo">) => boolean} */
export function seLee({ base, cara, filo }) {
  if (cara === base || filo === base) return false;
  const [fondo, letra] = [TINTAS[base], TINTAS[cara]];
  return (
    contraste(letra, fondo) >= LEE.fondo ||
    contraste(letra, TINTA) >= LEE.contorno ||
    contraste(fondo, TINTA) >= LEE.contorno
  );
}

/** Los campos sueltos de una guardada. @type {(g: Guardada) => Record<Campo, string>} */
const campos = ({ colores, letra, adorno, cono, madera }) => ({
  ...colores,
  letra,
  adorno,
  cono,
  madera,
});
/** De regreso a su forma; siempre en el mismo orden, porque se guarda.
 * @type {(de: { semilla: number, nombre: string, raspones: number }, c: any) => Guardada} */
const arma = ({ semilla, nombre, raspones }, c) => ({
  semilla,
  nombre,
  letra: c.letra,
  colores: { base: c.base, cara: c.cara, filo: c.filo, tapa: c.tapa },
  adorno: c.adorno,
  cono: c.cono,
  madera: c.madera,
  raspones,
});

/** La que sale de una semilla, ya por campos. @type {(semilla: number) => Guardada} */
export function deSemilla(semilla) {
  const p = pinta(semilla);
  const madera = MADERAS.find((id) => MADERA[id] === p.madera);
  return arma(p, { ...p, ...p.colores, madera });
}
/** Como la pide el dibujo. `nombre`: el que le pusiste; vacío, el suyo.
 * @type {(g: Guardada, nombre?: string) => Pinta} */
export const paraDibujar = (g, nombre = "") => ({
  ...g,
  nombre: nombre || g.nombre,
  madera: MADERA[g.madera],
});

/** Cambia lo que digas, si ya lo tienes y el nombre se sigue leyendo.
 * @type {(g: Guardada, cambios: Cambios, ganadas: readonly string[]) =>
 *   { ok: true, pinta: Guardada } | { ok: false, motivo: NoPinta }} */
export function repinta(g, cambios, ganadas) {
  for (const [campo, id] of Object.entries(cambios)) {
    if (!Object.hasOwn(OPCIONES, campo))
      return { ok: false, motivo: "opcion-invalida" };
    const o = opcion(/** @type {Campo} */ (campo), id);
    if (!o) return { ok: false, motivo: "opcion-invalida" };
    if (o.pide && !ganadas.includes(o.pide))
      return { ok: false, motivo: "falta-ganarla" };
  }
  const otra = arma(g, { ...campos(g), ...cambios });
  return seLee(otra.colores)
    ? { ok: true, pinta: otra }
    : { ok: false, motivo: "no-se-lee" };
}

/** Lee una guardada. Lo que no se entienda sale de su semilla; sin semilla, de
 * `semilla`. @type {(d: any, semilla: number) => Guardada} */
export function lee(d, semilla) {
  const suya = deSemilla(
    Number.isSafeInteger(d?.semilla) ? d.semilla : semilla,
  );
  const puso = { ...d, ...d?.colores };
  const c = campos(suya);
  for (const campo of CAMPOS)
    if (opcion(campo, puso[campo])) c[campo] = puso[campo];
  const nombre = typeof d?.nombre === "string" ? limpia(d.nombre) : "";
  const raspones = Number.isInteger(d?.raspones) ? d.raspones : suya.raspones;
  const queda = {
    semilla: suya.semilla,
    nombre: nombre || suya.nombre,
    // Más de tantos ya no es un trompo raspado: es un guardado descompuesto.
    raspones: raspones >= 0 && raspones <= 100 ? raspones : suya.raspones,
  };
  const leida = arma(queda, c);
  return seLee(leida.colores) ? leida : arma(queda, { ...c, ...suya.colores });
}

/** A cuál de las cuatro de siempre se parece cada una de las que se ganan.
 * @type {Partial<Record<Tinta, Tinta>>} */
const PARECIDA = { turquesa: "azul", rosa: "rojo" };
/** Tu pinta, como la tienen que ver `contraria` y `contrarias` para no darle a un
 * vecino un color que se confunda con el tuyo. @type {(p: Pinta) => Pinta} */
export const paraRivales = (p) => ({
  ...p,
  colores: {
    ...p.colores,
    base: PARECIDA[p.colores.base] ?? p.colores.base,
  },
});
