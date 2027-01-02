// Las familias de trompos (ADR 0040): su arte es fijo y solo cambia el nombre.
// Aquí van los datos; cómo se dibuja cada modelo, en `src/dibujo/familias/`. Los
// de siempre, «patio», salen de una semilla (`pinta`) y no llevan familia.
import { LARGO } from "./pinta.js";
import { MADERA } from "./tintas.js";
/** @import { Colores, Letra, Pinta } from "./pinta.js" */

/**
 * @typedef {object} Modelo
 * @property {string} nombre  el de fábrica: va en el empaque, no en el trompo
 * @property {number} semilla  por dónde se raja y sus rayas de velocidad
 * @property {Colores} colores  las tintas más parecidas, para lo que no conoce
 *   familias: su seña en la mesa, el rival que le toca y una pieza suelta
 *
 * @typedef {object} Familia
 * @property {string} nombre
 * @property {Letra} letra
 * @property {Record<string, Modelo>} modelos
 *
 * @typedef {Pinta & { familia: string, modelo: string }} PintaDeFamilia
 */

/** Los ids se guardan: no se cambian. @type {Record<string, Familia>} */
export const FAMILIAS = {
  merced: {
    nombre: "Los de la Merced",
    letra: "manuscrita",
    modelos: {
      yunque: {
        nombre: "El Yunque",
        semilla: 4004,
        colores: { base: "rojo", cara: "papel", filo: "azul", tapa: "azul" },
      },
      bascula: {
        nombre: "La Báscula",
        semilla: 4001,
        colores: { base: "oro", cara: "papel", filo: "rojo", tapa: "papel" },
      },
    },
  },
  ring: {
    nombre: "Fieras del Ring",
    letra: "bloque",
    modelos: {
      candado: {
        nombre: "El Candado",
        semilla: 4002,
        colores: { base: "azul", cara: "papel", filo: "oro", tapa: "papel" },
      },
    },
  },
  atomicos: {
    nombre: "Los Atómicos",
    letra: "gorda",
    modelos: {
      grillo: {
        nombre: "El Grillo",
        semilla: 4005,
        colores: {
          base: "turquesa",
          cara: "papel",
          filo: "oro",
          tapa: "papel",
        },
      },
      "canica-7": {
        nombre: "Canica 7",
        semilla: 4003,
        colores: { base: "rojo", cara: "papel", filo: "azul", tapa: "azul" },
      },
    },
  },
};

/** Todos, con su familia. @type {() => { familia: string, modelo: string }[]} */
export const modelos = () =>
  Object.entries(FAMILIAS).flatMap(([familia, f]) =>
    Object.keys(f.modelos).map((modelo) => ({ familia, modelo })),
  );

/** La de siempre: la que se pinta por campos. */
export const PATIO = "patio";
/** @typedef {{ familia: string, modelo: string }} Arte  cómo se guarda en un trompo
 *   (ADR 0039); en el patio, sin modelo */
/** Si esta versión lo conoce. Uno que no, se ve como del patio pero sigue siendo lo
 * que es. @type {(a: Arte) => boolean} */
export const seConoce = ({ familia, modelo }) =>
  Object.hasOwn(FAMILIAS, familia) &&
  Object.hasOwn(FAMILIAS[familia].modelos, modelo);
/** Si se puede repintar. Uno desconocido tampoco: su arte es de otra versión.
 * @type {(a: Arte) => boolean} */
export const sePinta = ({ familia }) => familia === PATIO;
/** Lee lo guardado. Lo que no se conoce se conserva tal cual; sin nada, es del patio.
 * @type {(t: any) => Arte} */
export function lee(t) {
  const familia = typeof t?.familia === "string" ? t.familia : "";
  const modelo = typeof t?.modelo === "string" ? t.modelo : "";
  return familia ? { familia, modelo } : { familia: PATIO, modelo: "" };
}

/** La pinta de un modelo, con el nombre de quien juega. Se dibuja como cualquier
 * otra. @type {(familia: string, modelo: string, nombre: string) => PintaDeFamilia} */
export function pintaDe(familia, modelo, nombre) {
  if (!seConoce({ familia, modelo }))
    throw new Error(`Modelo desconocido: ${familia}/${modelo}`);
  const f = FAMILIAS[familia];
  const { semilla, colores } = f.modelos[modelo];
  return {
    familia,
    modelo,
    semilla,
    nombre: [...nombre].slice(0, LARGO).join(""),
    letra: f.letra,
    colores: { ...colores },
    adorno: "estrella",
    cono: null,
    madera: MADERA.clara,
    raspones: 0,
  };
}
