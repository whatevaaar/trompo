// Dónde se juega: lo último que escogiste, o lo que pide el enlace.
import { ESCENARIOS, esEscenario } from "../piezas/escenarios.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Ficha } from "../piezas/ficha.js" */

/** Con `?escenario=` el enlace escoge por ti, como si lo hubieras tocado. Lo que
 * no exista se ignora.
 * @type {(ficha: Ficha | null, busca?: string) => Escenario} */
export function dondeQuedo(ficha, busca = location.search) {
  const pide = new URLSearchParams(busca).get("escenario");
  if (esEscenario(pide)) return pide;
  const suyo = ficha?.elige.lugar;
  return esEscenario(suyo) ? suyo : "patio";
}
/** Lo que está escogido en La reta. De paso, el botón de Inicio lo dice.
 * @type {() => Escenario} */
export function dondeJuegas() {
  const puesto = /** @type {HTMLInputElement} */ (
    document.querySelector('input[name="lugar"]:checked')
  );
  const lugar = /** @type {Escenario} */ (puesto.value);
  /** @type {HTMLElement} */ (document.getElementById("a-reta")).textContent =
    ESCENARIOS[lugar].vamos;
  return lugar;
}
