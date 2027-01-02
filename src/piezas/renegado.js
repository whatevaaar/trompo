// El trompo que te dejó tu abuelo (ADR 0044): con él se empieza. Se puede repintar como
// cualquiera, pero sus tres golpes se quedan: lo que lo hace ser él es su semilla.
import { idInicial, porLugar } from "./coleccion.js";
import { PATIO, sePinta } from "./familias.js";
import { HEREDADA, SIEMPRE, acomoda, esElRenegado } from "./juego.js";
/** @import { Juego, Trompo } from "./juego.js" */
/** @import { Guardada } from "./pintado.js" */

export { esElRenegado };
/** @type {Guardada} */
export const RENEGADO = {
  semilla: HEREDADA,
  nombre: "El Renegado",
  letra: "rotulo",
  colores: { base: "rojo", cara: "papel", filo: "oro", tapa: "azul" },
  adorno: "estrella",
  cono: "espiral",
  madera: "tostada",
  raspones: 72,
};

/** Quien empieza, empieza con él. @type {(j: Juego) => Juego} */
export const conElRenegado = (j) => ({
  ...j,
  trompos: j.trompos.map((t, i) => (i ? t : { ...t, pinta: RENEGADO })),
});

/** Con las piezas de siempre. Los de familia son como son.
 * @type {(t: Trompo) => Trompo} */
const desarmado = (t) =>
  sePinta(t) ? { ...t, puestas: porLugar((l) => idInicial(l, SIEMPRE[l])) } : t;
/** A quien ya jugaba le llega aparte, con las piezas de siempre. Las ganadas son para
 * él: las que traía otro del patio quedan en el cajón (ADR 0047). Se juega con él, si no hay una partida a medias.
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
  const trompos = [...j.trompos.map(desarmado), t];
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
