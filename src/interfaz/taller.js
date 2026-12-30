// El formulario para armar un trompo en el patio de pruebas.
import { CABEZAS, CUERPOS, PUNTAS } from "../piezas/catalogo.js";
/** @import { Ficha } from "../piezas/ficha.js" */

/** @type {(ids: string[]) => [string, string][]} */
const iguales = (ids) => ids.map((id) => [id, id]);
/** @type {Record<string, [string, string][]>} */
const OPCIONES = {
  punta: iguales(Object.keys(PUNTAS)),
  cuerpo: Object.keys(CUERPOS).map((k) => [k, k === "panzon" ? "panzón" : k]),
  cabeza: iguales(Object.keys(CABEZAS)),
  mano: iguales(["derecha", "zurda"]),
  rival: iguales(["novato", "aprendiz", "experto"]),
};
const INICIAL = new Map([
  ["punta", "bola"],
  ["cuerpo", "panzon"],
  ["cabeza", "plana"],
  ["mano", "derecha"],
  ["rival", "aprendiz"],
]);
const forma = () =>
  /** @type {HTMLFormElement} */ (document.getElementById("taller"));

const nombre = () =>
  /** @type {HTMLInputElement} */ (document.getElementById("nombre"));

/** Arma el formulario con lo que ya habías escogido.
 * @type {(ficha: Ficha | null) => void} */
export function taller(ficha) {
  nombre().value = ficha?.nombre ?? "";
  // «Listo» en el teclado cierra el nombre; no lanza la partida.
  nombre().addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    nombre().blur();
  });
  for (const [grupo, lista] of Object.entries(OPCIONES)) {
    const antes = ficha?.elige[grupo];
    const vale = lista.some(([id]) => id === antes);
    const puesto = vale ? antes : INICIAL.get(grupo);
    for (const [id, texto] of lista) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      const span = document.createElement("span");
      Object.assign(input, { type: "radio", name: grupo, value: id });
      input.checked = puesto === id;
      span.textContent = texto;
      label.append(input, span);
      document.getElementById(`f-${grupo}`)?.append(label);
    }
  }
}
/** Tu nombre, ya limpio, y cómo se llama si lo dejas vacío.
 * @type {(propio: string, suyo: string) => void} */
export function rotulo(propio, suyo) {
  nombre().value = propio;
  nombre().placeholder = suyo;
}
/** Todo lo escogido, sin el nombre. @type {() => Record<string, string>} */
export const escogido = () =>
  Object.fromEntries(Object.keys(OPCIONES).map((g) => [g, elegido(g)]));
/** @type {(grupo: string) => string} */
export const elegido = (grupo) =>
  String(new FormData(forma()).get(grupo) ?? INICIAL.get(grupo));
/** @type {(f: () => void) => void} */
export const alCambiar = (f) => forma().addEventListener("change", f);
