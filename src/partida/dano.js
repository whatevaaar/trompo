// Desgaste de las piezas (ADR 0007): lo causan los golpes, no el marcador.
// Cuatro estados; rinden igual hasta romperse. Un golpe baja uno, como máximo.
import { ESTADOS, ROTA } from "../piezas/estados.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Golpe } from "../fisica/mundo.js" */

/** @typedef {Record<Lugar, number>} Piezas  el estado de cada pieza puesta */

export { ESTADOS, ROTA };
/** «punta rajada», «cuerpo rajado». @type {(l: Lugar, n: number) => string} */
export const estado = (l, n) =>
  `${l} ${l === "cuerpo" ? ESTADOS[n].replace(/a$/, "o") : ESTADOS[n]}`;

export const AGUANTE = {
  // Impulso (g·cm/s) desde el que un golpe deja marca, según qué lo recibe.
  punta: 6000,
  cuerpo: 1800,
  cabeza: 1800,
  // Un picotazo rebota varias veces: por este rato cuenta como uno (s).
  respiro: 0.3,
};

/** @type {() => Piezas} */
export const sanas = () => ({ punta: 0, cuerpo: 0, cabeza: 0 });

/** Qué pieza de cada lado marca este golpe. Solo pica la punta: panza contra
 * panza empuja, pero no raja.
 * @type {(g: Golpe) => { lado: number, lugar: Lugar }[]} */
export function marcas(g) {
  if (g.conA !== "punta" && g.conB !== "punta") return [];
  return [
    { lado: g.a, lugar: g.conA },
    { lado: g.b, lugar: g.conB },
  ].filter((m) => g.fuerza > AGUANTE[m.lugar]);
}

/** Baja un estado. → true si se rompió. @type {(p: Piezas, lugar: Lugar) => boolean} */
export function desgasta(p, lugar) {
  p[lugar] = Math.min(ROTA, p[lugar] + 1);
  return p[lugar] === ROTA;
}

/** Lo peor de cada pieza. Entre rondas una rota se cambia por un repuesto: hay que
 * juntar el daño antes de `anota`, o la rotura se olvida.
 * @type {(a: Piezas, b: Piezas) => Piezas} */
export const peor = (a, b) => ({
  punta: Math.max(a.punta, b.punta),
  cuerpo: Math.max(a.cuerpo, b.cuerpo),
  cabeza: Math.max(a.cabeza, b.cabeza),
});
