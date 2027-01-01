// Lo que se escoge en el menú, como datos (ADR 0025), y lo que está escogido.
// Quien lo pinta y quien lo guarda lo leen de aquí.
import { CABEZAS, CUERPOS, PUNTAS } from "../piezas/catalogo.js";
import { ESCENARIOS } from "../piezas/escenarios.js";
import { limpia } from "../piezas/ficha.js";
import { dondeQuedo } from "./donde.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Ficha } from "../piezas/ficha.js" */

/**
 * @typedef {object} Grupo
 * @property {string} id  con él se guarda en la ficha: no se cambia
 * @property {string} rotulo
 * @property {[string, string, string?][]} opciones  lo que se guarda y lo que se lee
 * @property {string} inicial
 * @property {boolean} [pieza]  lo escogido lo dice la colección (ADR 0032): a la
 *   ficha no va
 */

/** @type {(ids: string[]) => [string, string, string?][]} */
const iguales = (ids) => ids.map((id) => [id, id]);
const MANOS = ["derecha", "zurda"];
/** @type {Record<"taller" | "reta", Grupo[]>} */
export const GRUPOS = {
  taller: [
    {
      id: "cabeza",
      rotulo: "Cabeza",
      opciones: iguales(Object.keys(CABEZAS)),
      inicial: "plana",
      pieza: true,
    },
    {
      id: "cuerpo",
      rotulo: "Cuerpo",
      opciones: Object.keys(CUERPOS).map((k) => [
        k,
        k === "panzon" ? "panzón" : k,
      ]),
      inicial: "panzon",
      pieza: true,
    },
    {
      id: "punta",
      rotulo: "Punta",
      opciones: iguales(Object.keys(PUNTAS)),
      inicial: "bola",
      pieza: true,
    },
    {
      id: "mano",
      rotulo: "Cuerda",
      opciones: iguales(MANOS),
      inicial: "derecha",
    },
  ],
  reta: [
    {
      id: "lugar",
      rotulo: "Dónde",
      opciones: Object.entries(ESCENARIOS).map(([k, e]) => [
        k,
        e.nombre,
        e.aviso,
      ]),
      inicial: "patio",
    },
    {
      id: "rival",
      rotulo: "Contra",
      opciones: iguales(["novato", "aprendiz", "experto"]),
      inicial: "aprendiz",
    },
    {
      id: "va",
      rotulo: "Cómo",
      opciones: [
        ["mentis", "De a mentís"],
        ["devis", "De a devis"],
        ["bolita", "La bolita, tú contra dos"],
      ],
      inicial: "mentis",
    },
  ],
};
const TODOS = Object.values(GRUPOS).flat();
const EN_FICHA = TODOS.filter((g) => !g.pieza);

/** Lo escogido antes; lo que falta o ya no existe, en su inicial.
 * @type {(elige?: Record<string, string>) => Record<string, string>} */
export const completa = (elige = {}) =>
  Object.fromEntries(
    EN_FICHA.map(({ id, opciones, inicial }) => [
      id,
      opciones.some(([o]) => o === elige[id]) ? elige[id] : inicial,
    ]),
  );

/**
 * @typedef {object} Eleccion
 * @property {(grupo: string) => string} de
 * @property {(grupo: string, id: string) => boolean} pon  → si cambió
 * @property {() => void} otraMano
 * @property {() => string} nombre  el que le pusiste; vacío, el de su pinta
 * @property {(n: string) => boolean} nombra  → si cambió
 * @property {() => Record<string, string>} todo  sin el nombre
 */
/** Lo escogido, a partir de lo guardado. Lo que no existe no se puede poner.
 * @type {(ficha: Ficha | null, busca?: string) => Eleccion} */
export function eleccion(ficha, busca) {
  const elige = { ...completa(ficha?.elige), lugar: dondeQuedo(ficha, busca) };
  /** @type {Record<string, string>} */
  const puesto = elige;
  let nombre = ficha?.nombre ?? "";
  return {
    de: (grupo) => puesto[grupo],
    pon(grupo, id) {
      const g = EN_FICHA.find((g) => g.id === grupo);
      const existe = g?.opciones.some(([o]) => o === id);
      if (!existe || puesto[grupo] === id) return false;
      puesto[grupo] = id;
      return true;
    },
    otraMano() {
      this.pon("mano", MANOS[1 - MANOS.indexOf(puesto.mano)]);
    },
    nombre: () => nombre,
    nombra(n) {
      const nuevo = limpia(n);
      const cambia = nuevo !== nombre;
      nombre = nuevo;
      return cambia;
    },
    todo: () => ({ ...puesto }),
  };
}
/** Una pieza, como se lee en el taller. @type {(lugar: string, modelo: string) => string} */
export const comoSeLee = (lugar, modelo) =>
  TODOS.find(({ id }) => id === lugar)?.opciones.find(
    ([o]) => o === modelo,
  )?.[1] ?? modelo;
/** Las de un trompo. @type {(a: Armado) => string} */
export const comoSeLeen = (a) =>
  /** @type {const} */ (["punta", "cuerpo", "cabeza"])
    .map((pieza) => comoSeLee(pieza, a[pieza]))
    .join(" · ");
