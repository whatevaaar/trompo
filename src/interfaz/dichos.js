// Lo que dicen las pantallas de la campaña (ADR 0041), en pocas palabras. Aquí no se
// decide nada: solo cómo se lee.
import { ESCENARIOS } from "../piezas/escenarios.js";
import { ESTADOS } from "../piezas/estados.js";
import { pesa } from "../piezas/caracter.js";
import { LUGARES } from "../piezas/catalogo.js";
import { VECINOS } from "../piezas/trofeos.js";
import { seLlaman } from "./armario.js";
import { comoSeLee } from "./opciones.js";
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

/** Lo que dice el vecino. @type {(f: { contra: string[], pide: Ejemplar | null, tiene: Ejemplar | null, revancha: boolean, repite?: boolean }) => string} */
export function globo({ pide, tiene, revancha, repite }) {
  if (repite) return "«¿Otra vez tú? Órale, échale.»";
  if (pide && tiene)
    return `«Ya tengo tu ${pieza(tiene)}. Si te gano, también tu ${pieza(pide)}.»`;
  if (pide) return `«Si te gano, me quedo con tu ${pieza(pide)}.»`;
  if (tiene)
    return `«Aquí tengo tu ${pieza(tiene)}. Gáname y te ${lo(tiene)} regreso.»`;
  return revancha
    ? "«¿La dorada? Pon una punta o un cuerpo ganado y hablamos.»"
    : "«¿Jugamos? Hoy no te pido nada.»";
}
/** Lo que conviene saber antes de «¡Va!».
 * @type {(f: { contra: string[], pide: Ejemplar | null, dorada: boolean, falta: string | null, donde: Escenario, repite?: boolean }, apuesta: { puesta: boolean, hay: boolean }) => string} */
export function nota({ contra, pide, dorada, falta, donde, repite }, { hay }) {
  if (repite) return "Ésta va por gusto: nada se daña ni se pierde.";
  if (falta === "falta-apostar")
    return hay
      ? "Ponte una punta o un cuerpo que hayas ganado, o juega por gusto."
      : "Tus puntas y cuerpos los tienen otros. Ésta va por puro gusto.";
  if (pide)
    return `Si ${lo(pide)} pierdes, te ${lo(pide)} regresa cuando le ganes.`;
  const { aviso } = ESCENARIOS[donde];
  if (contra.length > 1) return aviso ?? "Aquí nadie te pide nada.";
  if (!dorada && hay)
    return "Arriesga una punta o un cuerpo ganado y su estampa es dorada.";
  return "Si pierdes, no pasa nada: lo intentas otra vez.";
}
/** Lo que le hace el lugar a lo que traes: hoy solo la Azotea, que castiga lo ligero
 * (ADR 0037). `ojo`: te conviene cambiarlo. Vacío, si no hay nada que decir.
 * @type {(donde: Escenario, cuerpo: string) => { dice: string, ojo: boolean }} */
export function avisoDe(donde, cuerpo) {
  const { barranco, aviso } = ESCENARIOS[donde];
  if (!barranco || !aviso) return { dice: "", ojo: false };
  const suyo = pieza({ lugar: "cuerpo", modelo: cuerpo });
  const va = pesa(cuerpo);
  if (va < 0)
    return { dice: `Tu ${suyo} aquí sale volando: ponte otro.`, ojo: true };
  if (va > 0)
    return { dice: `Aquí lo ligero vuela: tu ${suyo} aguanta.`, ojo: false };
  return { dice: `${aviso}: ponte algo pesado.`, ojo: false };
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

/** Las que se rompieron, todas, y que tienen arreglo.
 * @type {(rotas: Lugar[]) => { rompio: string, compone: string }} */
function seRompio(rotas) {
  const van = rotas.map((l) => `${DE[l].el} ${l}`);
  const cuales = [van.slice(0, -1).join(", "), ...van.slice(-1)]
    .filter(Boolean)
    .join(" y ");
  return van.length > 1
    ? { rompio: `Se te rompieron ${cuales}`, compone: "se componen" }
    : { rompio: `Se te rompió ${cuales}`, compone: "se compone" };
}
/** Al perder la apostada: cómo regresa y, si se rompieron otras, cuáles. Si la rota es
 * la misma, no viene en `rotas` (`repite`, en `src/partida/campana.js`).
 * @type {(pierde: Ejemplar, rotas: Lugar[]) => string} */
function comoRegresa(pierde, rotas) {
  const { el, lo, o } = DE[pierde.lugar];
  if (!rotas.length) return `Gánale y te ${lo} regresa como nuev${o}.`;
  const { rompio, compone } = seRompio(rotas);
  return `${rompio}. Gánale: ${compone} y te regresa ${el} ${pierde.lugar}.`;
}
/** El título y lo de abajo, al acabar una de la campaña. `danado`: si entre lo tuyo
 * hay algo golpeado; si ganaste, había.
 * @type {(c: { gano: boolean, pierde: Ejemplar | null, rotas: Lugar[] }, contra: string[], danado: boolean) => { titulo: string, dice: string }} */
export function comoQuedo({ gano, pierde, rotas }, contra, danado) {
  const nombre = seLlaman(contra);
  if (gano)
    return {
      titulo: `¡Le ganaste a ${contra.length > 1 ? "la junta" : nombre}!`,
      dice: danado ? "Y tus piezas quedaron como nuevas." : "",
    };
  if (pierde)
    return {
      titulo: `${nombre} se quedó con tu ${pierde.lugar}`,
      dice: comoRegresa(pierde, rotas),
    };
  const { rompio, compone } = seRompio(rotas);
  const nada = danado
    ? "Lo golpeado se queda así hasta que ganes."
    : "No perdiste nada. Échale otra vez.";
  return {
    titulo: contra.length > 1 ? "Ganó la junta" : `Ganó ${nombre}`,
    dice: rotas.length ? `${rompio}: ${compone} cuando ganes.` : nada,
  };
}
