// Lo que dicen las pantallas de la campaña (ADR 0041), en pocas palabras. Aquí no se
// decide nada: solo cómo se lee.
import { ESCENARIOS } from "../piezas/escenarios.js";
import { ESTADOS } from "../piezas/estados.js";
import { LUGARES } from "../piezas/catalogo.js";
import { VECINOS } from "../piezas/trofeos.js";
import { seLlaman } from "./armario.js";
import { comoSeLee } from "./opciones.js";
import { VOCES } from "./voces.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar, Estados } from "../piezas/coleccion.js" */
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Pinta } from "../piezas/pinta.js" */

/** Lo que se gana, como para enseñarlo.
 * @typedef {{ que: "pieza", pieza: Ejemplar }
 *   | { que: "pintura", cual: string }
 *   | { que: "trompo", nombre: string, pinta: Pinta, armado: import("../piezas/catalogo.js").Armado }
 *   | { que: "estampa", vecino: string, es: "normal" | "dorada" }} Da
 */
/** @type {Record<Lugar, { el: string, lo: string, o: string }>} */
const DE = {
  punta: { el: "la", lo: "la", o: "a" },
  cuerpo: { el: "el", lo: "lo", o: "o" },
  cabeza: { el: "la", lo: "la", o: "a" },
};
/** «cuerpo ancho». @type {(e: Pick<Ejemplar, "lugar" | "modelo">) => string} */
export const pieza = ({ lugar, modelo }) => `${lugar} ${comoSeLee(modelo)}`;
/** «lo», o «la». @type {(e: Pick<Ejemplar, "lugar">) => string} */
export const lo = ({ lugar }) => DE[lugar].lo;
/** Lo que se gana: «su punta chata», «pintura rosa». @type {(da: Da) => string} */
export function loQueDa(da) {
  if (da.que === "pieza") return `su ${pieza(da.pieza)}`;
  if (da.que === "pintura") return `pintura ${da.cual}`;
  if (da.que === "trompo") return "su trompo completo";
  return da.es === "dorada" ? "su estampa dorada" : "su estampa";
}
/** «Don Clavo», o «La junta». @type {(contra: string[]) => string} */
export const quien = (contra) =>
  contra.length > 1 ? "La junta" : VECINOS[contra[0]];
/** «en la Carpintería». @type {(donde: Escenario) => string} */
export const enDonde = (donde) =>
  `${ESCENARIOS[donde].vamos.replace(/^Al /, "en el ").replace(/^A /, "en ")}`;

/** Lo que dice alguien. @type {(voz: string) => string} */
const dicho = (voz) => `«${voz}»`;
/** Lo que dice el vecino al verte. En la junta, nada: son dos.
 * @type {(contra: string[]) => string} */
export const globo = (contra) =>
  contra.length > 1 ? "" : dicho(VOCES[contra[0]].llega);
/** Por qué no se puede jugar todavía; vacío, si se puede.
 * @type {(falta: string | null, hay: boolean) => string} */
export function nota(falta, hay) {
  if (falta !== "falta-apostar") return "";
  return hay
    ? "Ponte una punta o un cuerpo que hayas ganado, o juega por gusto."
    : "Tus puntas y cuerpos los tienen otros. Ésta va por puro gusto.";
}
/** Cómo está lo que traes: «cuerpo rajado, punta rota»; vacío, sano.
 * @type {(dano?: Estados) => string} */
export const danado = (dano) =>
  LUGARES.filter((l) => dano?.[l])
    .map((l) => {
      const como = ESTADOS[dano?.[l] ?? 0];
      return `${l} ${como.slice(0, -1)}${DE[l].o}`;
    })
    .join(", ");

/** Las que se rompieron, todas; vacío, ninguna. @type {(rotas: Lugar[]) => string} */
function seRompio(rotas) {
  const van = rotas.map((l) => `${DE[l].el} ${l}`);
  const cuales = [van.slice(0, -1).join(", "), ...van.slice(-1)]
    .filter(Boolean)
    .join(" y ");
  if (!cuales) return "";
  return `Se te ${van.length > 1 ? "rompieron" : "rompió"} ${cuales}.`;
}
/** El título y lo de abajo, al acabar una de la campaña: lo que dice el vecino y, si
 * perdiste, qué se te rompió.
 * @type {(c: { gano: boolean, pierde: Ejemplar | null, rotas: Lugar[] }, contra: string[]) => { titulo: string, dice: string }} */
export function comoQuedo({ gano, pierde, rotas }, contra) {
  const junta = contra.length > 1;
  const nombre = junta ? "la junta" : seLlaman(contra);
  const voz = junta ? null : VOCES[contra[0]];
  if (gano)
    return {
      titulo: `¡Le ganaste a ${nombre}!`,
      dice: voz ? dicho(voz.pierde) : "",
    };
  return {
    titulo: pierde
      ? `${nombre} se quedó con tu ${pierde.lugar}`
      : `Ganó ${nombre}`,
    dice: [voz && dicho(voz.gana), seRompio(rotas)].filter(Boolean).join(" "),
  };
}
