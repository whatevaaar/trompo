// El trompo que te dejó tu abuelo (ADR 0044): con él se empieza. Se puede repintar como
// cualquiera, pero sus tres golpes se quedan: lo que lo hace ser él es su semilla.
import { idInicial, porLugar } from "./coleccion.js";
import { PATIO } from "./familias.js";
import { SIEMPRE, acomoda } from "./juego.js";
/** @import { Juego, Trompo } from "./juego.js" */
/** @import { Guardada } from "./pintado.js" */

/** Ninguna de las que salen al azar llega a ser negativa. */
const SEMILLA = -1936;
/** @type {Guardada} */
export const RENEGADO = {
  semilla: SEMILLA,
  nombre: "El Renegado",
  letra: "rotulo",
  colores: { base: "rojo", cara: "papel", filo: "oro", tapa: "azul" },
  adorno: "estrella",
  cono: "espiral",
  madera: "tostada",
  raspones: 72,
};
/** @type {(p: { semilla: number }) => boolean} */
export const esElRenegado = ({ semilla }) => semilla === SEMILLA;

/** Quien empieza, empieza con él. @type {(j: Juego) => Juego} */
export const conElRenegado = (j) => ({
  ...j,
  trompos: j.trompos.map((t, i) => (i ? t : { ...t, pinta: RENEGADO })),
});

/** A quien ya jugaba le llega aparte, con las piezas de siempre, y nada de lo suyo
 * cambia. Se juega con él, si no hay una partida a medias.
 * @type {(j: Juego) => Juego} */
export function hereda(j) {
  if (j.trompos.some((t) => esElRenegado(t.pinta))) return j;
  const mayor = Math.max(...j.trompos.map((t) => Number(t.id.slice(1))));
  /** @type {Trompo} */
  const t = {
    id: `t${mayor + 1}`,
    nombre: "",
    mano: "derecha",
    familia: PATIO,
    modelo: "",
    pinta: RENEGADO,
    puestas: porLugar((l) => idInicial(l, SIEMPRE[l])),
  };
  const trompos = [...j.trompos, t];
  return {
    ...j,
    trompos,
    caja: acomoda(j.caja, trompos),
    activo: j.partida ? j.activo : t.id,
  };
}

/** Sus golpes, y en qué parte de la vuelta va cada uno: de quién son se sabe en la
 * cuadra. */
export const GOLPES = {
  mella: 0.442,
  raspon: 0.557,
  rajada: 0.001,
};
