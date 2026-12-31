// Dónde se juega: lo último que escogiste, o lo que pide el enlace.
import { ESCENARIOS } from "../piezas/escenarios.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Ficha } from "../piezas/ficha.js" */

const LUGARES = /** @type {Escenario[]} */ (Object.keys(ESCENARIOS));
/** El nombre sale de nuestra lista, no de lo que llegó: se va a guardar.
 * @type {(id: string | null | undefined) => Escenario | undefined} */
const conocido = (id) => LUGARES.find((l) => l === id);

/** Con `?escenario=` el enlace escoge por ti, como si lo hubieras tocado. Lo que
 * no exista se ignora.
 * @type {(ficha: Ficha | null, busca?: string) => Escenario} */
export function dondeQuedo(ficha, busca = location.search) {
  const pide = new URLSearchParams(busca).get("escenario");
  return conocido(pide) ?? conocido(ficha?.elige.lugar) ?? "patio";
}
