// El formulario para armar un trompo en el patio de pruebas.
import { CABEZAS, CUERPOS, PUNTAS } from "../piezas/catalogo.js";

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

export function taller() {
  for (const [grupo, lista] of Object.entries(OPCIONES))
    for (const [id, texto] of lista) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      const span = document.createElement("span");
      Object.assign(input, { type: "radio", name: grupo, value: id });
      input.checked = INICIAL.get(grupo) === id;
      span.textContent = texto;
      label.append(input, span);
      document.getElementById(`f-${grupo}`)?.append(label);
    }
}
/** @type {(grupo: string) => string} */
export const elegido = (grupo) =>
  String(new FormData(forma()).get(grupo) ?? INICIAL.get(grupo));
/** @type {(f: () => void) => void} */
export const alCambiar = (f) => forma().addEventListener("change", f);
