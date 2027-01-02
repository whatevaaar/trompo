// Lo que dice el banco de una pieza (ADR 0042), en pocas palabras.
import { diceDe } from "../../piezas/caracter.js";
import { queCambia } from "../../piezas/comparar.js";
import { ESTADOS, ROTA } from "../../piezas/estados.js";
import { pintaDeTrompo } from "../../piezas/sello.js";
import { VECINOS } from "../../piezas/trofeos.js";
import { comoSeLee } from "../opciones.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Carta } from "../../piezas/banco.js" */

/** @type {Record<Lugar, { lo: string, o: string, este: string }>} */
const DE = {
  punta: { lo: "la", o: "a", este: "ésta" },
  cuerpo: { lo: "lo", o: "o", este: "éste" },
  cabeza: { lo: "la", o: "a", este: "ésta" },
};
/** «rajado», «rota». @type {(c: Carta) => string} */
const golpeada = ({ pieza: { estado, lugar } }) =>
  estado ? `${ESTADOS[estado].slice(0, -1)}${DE[lugar].o}` : "";
/** El renglón chico de una carta. @type {(c: Carta, mirada: boolean) => string} */
export function comoVa(c, mirada) {
  const { como, puesta, vecino, en, pieza } = c;
  if (mirada && !puesta && como === "tuya" && pieza.estado !== ROTA)
    return `¿${DE[pieza.lugar].este}?`;
  if (como === "falta") return `de ${VECINOS[vecino]}`;
  if (como === "prenda") return `con ${VECINOS[vecino]}`;
  if (en) return `en ${pintaDeTrompo(en).nombre}`;
  if (golpeada(c) || puesta) return golpeada(c) || `puest${DE[pieza.lugar].o}`;
  return pieza.inicial ? "de siempre" : `ganad${DE[pieza.lugar].o}`;
}
/** Todo junto, para quien lo oye. @type {(c: Carta) => string} */
export function seOye(c) {
  const { como, puesta, vecino, pieza } = c;
  const quien = VECINOS[vecino];
  const de = {
    tuya: quien ? `era de ${quien}` : pieza.inicial ? "de siempre" : "ganada",
    otro: c.en ? `la trae ${pintaDeTrompo(c.en).nombre}` : "",
    prenda: `la tiene ${quien}`,
    falta: `la da ${quien}`,
  }[como];
  return [
    comoSeLee(pieza.modelo),
    de,
    golpeada(c),
    puesta ? `puest${DE[pieza.lugar].o}` : "",
  ]
    .filter(Boolean)
    .join(", ");
}
/** La frase grande. `traes`: el modelo que trae puesto. @type {(c: Carta, traes: string) => string} */
export const frase = ({ pieza: { lugar, modelo }, puesta }, traes) =>
  puesta ? diceDe(lugar, modelo) : queCambia(lugar, traes, modelo);

/** Lo que hay que saber antes de ponérsela. `aMedias`: por qué nada se mueve.
 * @type {(c: Carta, aMedias: string, hay: number) => string} */
export function nota(c, aMedias, hay) {
  const { como, pieza, puesta, vecino, en } = c;
  const { lo, o } = DE[pieza.lugar];
  const quien = VECINOS[vecino];
  if (como === "falta")
    return `${mayuscula(lo)} da ${quien} en La cuadra: gánale.`;
  if (como === "prenda") return `${quien} se ${lo} quedó. Gánale y regresa.`;
  if (pieza.estado === ROTA) return `Está rot${o}: se compone cuando ganes.`;
  if (aMedias && !puesta) return `${aMedias}.`;
  if (en)
    return `${mayuscula(lo)} trae ${pintaDeTrompo(en).nombre}. ¿Se ${lo} pasas a éste?`;
  if (pieza.estado) return "Se compone cuando ganes.";
  if (!puesta) return quien ? `Era de ${quien}: lleva su sello.` : "";
  return hay > 1 ? "Toca otra para compararlas." : "";
}
/** @type {(t: string) => string} */
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** «Ponérselo». @type {(verbo: "Ponér" | "Pasár" | "Quitár", lugar: Lugar) => string} */
export const hazlo = (verbo, lugar) => `${verbo}se${DE[lugar].lo}`;
