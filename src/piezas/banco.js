// Lo que hay en el banco del taller (ADR 0042): las piezas de un lugar, tengas o no,
// de dónde salen y cómo quedaría tu trompo con una. No cambia nada.
import { CAMPANAS, CUADRA } from "./campanas.js";
import { CABEZAS, CUERPOS, PUNTAS } from "./catalogo.js";
import { activo, armadoDe, danoDe, dondeAnda, inicialesDe } from "./juego.js";
import { selloDe, sellosDe } from "./sello.js";
/** @import { Armado, Lugar } from "./catalogo.js" */
/** @import { Ejemplar, Estados } from "./coleccion.js" */
/** @import { Juego, Trompo } from "./juego.js" */
/** @import { Sellos } from "./sello.js" */

/**
 * @typedef {object} Carta
 * @property {Ejemplar} pieza
 * @property {"tuya" | "otro" | "prenda" | "falta"} como  otro: la trae otro de tus
 *   trompos. prenda: se la quedó un vecino. falta: nunca la has tenido
 * @property {boolean} puesta
 * @property {string} vecino  de quién era, quién la tiene o quién la da; vacío, de
 *   siempre
 * @property {Trompo | null} en  el trompo que la trae, si es otro
 */
const MODELOS = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };

/** Quién da ese modelo en la campaña. @type {(lugar: Lugar, modelo: string) => string} */
export const quienDa = (lugar, modelo) =>
  CAMPANAS[CUADRA].pasos.find(
    ({ premio: p }) =>
      p.que === "pieza" && p.lugar === lugar && p.modelo === modelo,
  )?.contra[0] ?? "";

/** Las de un lugar: primero las de siempre, luego las ganadas, las que tienen otros y
 * las que faltan. @type {(j: Juego, lugar: Lugar) => Carta[]} */
export function cartas(j, lugar) {
  const t = activo(j);
  /** @type {(pieza: Ejemplar) => Carta} */
  const tuya = (pieza) => {
    const suyo = pieza.inicial ? undefined : dondeAnda(j, pieza.id);
    const en = suyo && suyo.id !== t.id ? suyo : null;
    return {
      pieza,
      como: en ? "otro" : "tuya",
      puesta: t.puestas[lugar] === pieza.id,
      vecino: pieza.origen?.vecino ?? "",
      en,
    };
  };
  /** @type {(pieza: Ejemplar, como: "prenda" | "falta", vecino: string) => Carta} */
  const ajena = (pieza, como, vecino) => ({
    pieza,
    como,
    puesta: false,
    vecino,
    en: null,
  });
  const mias = [...inicialesDe(j), ...j.ganadas].filter(
    (e) => e.lugar === lugar,
  );
  const prendas = j.campanas[CUADRA].prendas.filter(
    (p) => p.pieza.lugar === lugar,
  );
  const hay = new Set(
    [...mias, ...prendas.map((p) => p.pieza)].map((e) => e.modelo),
  );
  const faltan = Object.keys(MODELOS[lugar])
    .filter((modelo) => !hay.has(modelo))
    .map((modelo) => ({
      id: `falta-${modelo}`,
      lugar,
      modelo,
      estado: 0,
      origen: null,
      inicial: false,
    }));
  return [
    ...mias.map(tuya),
    ...prendas.map((p) => ajena(p.pieza, "prenda", p.tiene)),
    ...faltan.map((p) => ajena(p, "falta", quienDa(lugar, p.modelo))),
  ];
}

/** Tu trompo como quedaría con esa pieza.
 * @type {(j: Juego, pieza: Ejemplar) => { armado: Armado, dano: Estados, sellos: Sellos }} */
export function probando(j, pieza) {
  const t = activo(j);
  const { lugar, modelo, estado } = pieza;
  return {
    armado: { ...armadoDe(j, t), [lugar]: modelo },
    dano: { ...danoDe(j, t), [lugar]: estado },
    sellos: { ...sellosDe(j, t), [lugar]: selloDe(pieza) ?? undefined },
  };
}
