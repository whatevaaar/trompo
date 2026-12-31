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
    },
    {
      id: "cuerpo",
      rotulo: "Cuerpo",
      opciones: Object.keys(CUERPOS).map((k) => [
        k,
        k === "panzon" ? "panzón" : k,
      ]),
      inicial: "panzon",
    },
    {
      id: "punta",
      rotulo: "Punta",
      opciones: iguales(Object.keys(PUNTAS)),
      inicial: "bola",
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
  ],
};
const TODOS = Object.values(GRUPOS).flat();

/** Lo escogido antes; lo que falta o ya no existe, en su inicial.
 * @type {(elige?: Record<string, string>) => Record<string, string>} */
export const completa = (elige = {}) =>
  Object.fromEntries(
    TODOS.map(({ id, opciones, inicial }) => [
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
      const g = TODOS.find((g) => g.id === grupo);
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
/** Las piezas de un trompo, como se leen en el taller.
 * @type {(a: Armado) => string} */
export const comoSeLeen = (a) =>
  /** @type {const} */ (["punta", "cuerpo", "cabeza"])
    .flatMap((pieza) => {
      const g = TODOS.find(({ id }) => id === pieza);
      return g?.opciones.filter(([o]) => o === a[pieza]) ?? [];
    })
    .map(([, texto]) => texto)
    .join(" · ");
