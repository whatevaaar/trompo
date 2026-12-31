// Lo que se escoge en el menú, como datos: cada pantalla pinta sus grupos
// (ADR 0020). Agregar uno es agregar un renglón aquí.
import { CABEZAS, CUERPOS, PUNTAS } from "../piezas/catalogo.js";
import { ESCENARIOS } from "../piezas/escenarios.js";
import { limpia } from "../piezas/ficha.js";
import { dondeQuedo } from "./donde.js";
import { estampa } from "./estampas.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Ficha } from "../piezas/ficha.js" */

/**
 * @typedef {object} Grupo
 * @property {string} id  con él se guarda en la ficha: no se cambia
 * @property {string} rotulo
 * @property {[string, string][]} opciones  lo que se guarda y lo que se lee
 * @property {string} inicial
 * @property {(id: any) => SVGElement} [estampa]  se escoge por su dibujo
 */

/** @type {(ids: string[]) => [string, string][]} */
const iguales = (ids) => ids.map((id) => [id, id]);
/** @type {Record<"taller" | "reta", Grupo[]>} */
export const GRUPOS = {
  taller: [
    {
      id: "punta",
      rotulo: "Punta",
      opciones: iguales(Object.keys(PUNTAS)),
      inicial: "bola",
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
      id: "cabeza",
      rotulo: "Cabeza",
      opciones: iguales(Object.keys(CABEZAS)),
      inicial: "plana",
    },
    {
      id: "mano",
      rotulo: "Cuerda",
      opciones: iguales(["derecha", "zurda"]),
      inicial: "derecha",
    },
  ],
  reta: [
    {
      id: "rival",
      rotulo: "Contra",
      opciones: iguales(["novato", "aprendiz", "experto"]),
      inicial: "aprendiz",
    },
    {
      id: "lugar",
      rotulo: "Dónde",
      opciones: Object.entries(ESCENARIOS).map(([k, e]) => [k, e.nombre]),
      inicial: "patio",
      estampa,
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

const nombre = () =>
  /** @type {HTMLInputElement} */ (document.getElementById("nombre"));

/** @type {(g: Grupo, puesto: string) => HTMLFieldSetElement} */
function renglon({ id, rotulo, opciones, estampa }, puesto) {
  const grupo = document.createElement("fieldset");
  if (estampa) grupo.className = "estampas";
  const legend = document.createElement("legend");
  legend.textContent = rotulo;
  grupo.append(legend);
  for (const [value, texto] of opciones) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    const span = document.createElement("span");
    Object.assign(input, { type: "radio", name: id, value });
    input.checked = value === puesto;
    span.textContent = texto;
    if (estampa) span.prepend(estampa(value));
    label.append(input, span);
    grupo.append(label);
  }
  return grupo;
}
/** Llena cada pantalla con lo que ya habías escogido.
 * @type {(ficha: Ficha | null) => void} */
export function llena(ficha) {
  nombre().value = ficha?.nombre ?? "";
  /** @type {Record<string, string>} */
  const puesto = { ...completa(ficha?.elige), lugar: dondeQuedo(ficha) };
  for (const [pantalla, grupos] of Object.entries(GRUPOS))
    document
      .querySelector(`#${pantalla} .grupos`)
      ?.append(...grupos.map((g) => renglon(g, puesto[g.id])));
}
/** El nombre que le pusiste, ya limpio. @type {() => string} */
export const escrito = () => limpia(nombre().value);
/** Pone tu nombre donde se lee; si lo dejas vacío, el de su pinta.
 * @type {(suyo: string) => string} */
export function rotulo(suyo) {
  const propio = escrito();
  nombre().value = propio;
  nombre().placeholder = suyo;
  for (const id of ["mio", "nombre-0"])
    /** @type {HTMLElement} */ (document.getElementById(id)).textContent =
      propio || suyo;
  return propio || suyo;
}
/** @type {(grupo: string) => string} */
export const elegido = (grupo) =>
  /** @type {HTMLInputElement} */ (
    document.querySelector(`input[name="${grupo}"]:checked`)
  ).value;
/** Las piezas de un trompo, como se leen en el taller.
 * @type {(a: Armado) => string} */
export const comoSeLeen = (a) =>
  GRUPOS.taller
    .flatMap(({ id, opciones }) =>
      opciones.filter(([o]) => o === /** @type {any} */ (a)[id]),
    )
    .map(([, texto]) => texto)
    .join(" · ");
/** Todo lo escogido, sin el nombre. @type {() => Record<string, string>} */
export const escogido = () =>
  Object.fromEntries(TODOS.map(({ id }) => [id, elegido(id)]));
