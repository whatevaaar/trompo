// Lo que hay en el banco del taller (ADR 0042): las piezas de un lugar, tengas o no,
// de dónde salen y cómo quedaría tu trompo con una. No cambia nada.
import { CAMPANAS, CUADRA } from "./campanas.js";
import { CABEZAS, CUERPOS, PUNTAS } from "./catalogo.js";
import { activo, armadoDe, danoDe, dondeAnda, inicialesDe } from "./juego.js";
import { selloDe, sellosDe } from "./sello.js";
/** @import { Armado, Lugar } from "./catalogo.js" */
/** @import { Ejemplar, Estados } from "./coleccion.js" */
/** @import { Juego } from "./juego.js" */
/** @import { Sellos } from "./sello.js" */

/**
 * @typedef {object} Carta
 * @property {Ejemplar} pieza
 * @property {"tuya" | "falta"} como  falta: nunca la has tenido
 * @property {boolean} puesta
 * @property {string} vecino  de quién era o quién la da; vacío, de siempre
 */
const MODELOS = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };

/** Quién da ese modelo en la campaña. @type {(lugar: Lugar, modelo: string) => string} */
export const quienDa = (lugar, modelo) =>
  CAMPANAS[CUADRA].pasos.find(
    ({ premio: p }) =>
      p.que === "pieza" && p.lugar === lugar && p.modelo === modelo,
  )?.contra[0] ?? "";

/** Las de un lugar: primero las de siempre, luego las ganadas y las que faltan. Las de
 * un trompo que no se desarma no andan sueltas (ADR 0047).
 * @type {(j: Juego, lugar: Lugar) => Carta[]} */
export function cartas(j, lugar) {
  const t = activo(j);
  const mias = [...inicialesDe(j), ...j.ganadas].filter((e) => {
    const suyo = e.inicial ? undefined : dondeAnda(j, e.id);
    return e.lugar === lugar && (!suyo || suyo.id === t.id);
  });
  const hay = new Set(mias.map((e) => e.modelo));
  const faltan = Object.keys(MODELOS[lugar]).filter((m) => !hay.has(m));
  return [
    ...mias.map(
      (pieza) =>
        /** @type {Carta} */ ({
          pieza,
          como: "tuya",
          puesta: t.puestas[lugar] === pieza.id,
          vecino: pieza.origen?.vecino ?? "",
        }),
    ),
    ...faltan.map(
      (modelo) =>
        /** @type {Carta} */ ({
          pieza: {
            id: `falta-${modelo}`,
            lugar,
            modelo,
            estado: 0,
            origen: null,
            inicial: false,
          },
          como: "falta",
          puesta: false,
          vecino: quienDa(lugar, modelo),
        }),
    ),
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
