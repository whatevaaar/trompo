// Del guardado de antes al de ahora (ADR 0039). Lo de antes eran tres textos: la
// ficha (ADR 0013), la colección (ADR 0031) y el acomodo de la caja (ADR 0021). Aquí
// no se escribe ni se borra nada: solo se dice cómo queda.
import { abre, esFutura, lee, listaDe, numero } from "./cofre.js";
import { limpia } from "./ficha.js";
import { destraba, mete, nuevo } from "./juego.js";
import { muestra, rapidaDe } from "./lectura.js";
import { deSemilla } from "./pintado.js";
import { conElRenegado } from "./renegado.js";
/** @import { Juego } from "./juego.js" */

/**
 * @typedef {object} Viejo
 * @property {string | null} ficha
 * @property {string | null} coleccion
 * @property {boolean} jugo       si hay cualquier cosa de antes, aunque no se lea
 * @property {readonly number[]} acomodo  ya leído: 0 tu trompo, -1 hueco
 */

/** Si algo lo guardó una versión que ésta no conoce.
 * @type {(v: Viejo) => boolean} */
export const esDeDespues = ({ ficha, coleccion }) =>
  esFutura(ficha) || esFutura(coleccion);

/** Lo que se pueda leer de la ficha, aunque le falten partes.
 * @type {(texto: string | null, semilla: number) => { semilla: number, nombre: string, elige: Record<string, string> }} */
function fichaDe(texto, semilla) {
  const d = abre(texto);
  const elige = Object.entries(d?.elige ?? {}).filter(
    ([, v]) => typeof v === "string",
  );
  return {
    semilla: Number.isSafeInteger(d?.semilla) ? d.semilla : semilla,
    nombre: typeof d?.nombre === "string" ? limpia(d.nombre) : "",
    elige: Object.fromEntries(elige),
  };
}

/** El juego de ahora, con todo lo de antes. Empieza la campaña desde el principio. Una
 * reta de a devis a medias se cancela: nadie cobra y las piezas quedan como estaban.
 * `semilla`: para la pinta, si no había. Con lo mismo, da siempre lo mismo.
 * @type {(v: Viejo, semilla: number) => Juego} */
export function muda({ ficha, coleccion, jugo, acomodo }, semilla) {
  if (!jugo) return conElRenegado(nuevo(semilla));
  const f = fichaDe(ficha, semilla);
  // Las puestas que no se entiendan salen de la ficha, como siempre.
  const { coleccion: c } = lee(coleccion, f.elige);
  const base = nuevo(f.semilla);
  return {
    ...base,
    iniciales: "nueve",
    sigue: c.sigue,
    // Ya no hay tope: las que esperaban lugar entran.
    ganadas: [...c.ganadas, ...c.espera],
    trompos: [
      {
        ...base.trompos[0],
        nombre: f.nombre,
        mano: f.elige.mano === "zurda" ? "zurda" : "derecha",
        pinta: deSemilla(f.semilla),
        puestas: c.puestas,
      },
    ],
    caja: acomodo.map((n) => {
      if (n < 0) return null;
      return n ? muestra(n) : base.trompos[0].id;
    }),
    regalaron: c.regalaron,
    rapida: rapidaDe({
      enemigos: f.elige.va === "bolita" ? 2 : 1,
      nivel: f.elige.rival,
      donde: f.elige.lugar,
    }),
    viejo: c.sigue,
  };
}

/** Con quién había una apuesta de las de antes: se cancela sin cobrar, y hay que
 * decirlo. Vacío, si no había. @type {(coleccion: string | null) => string} */
export const cancelada = (coleccion) =>
  lee(coleccion).coleccion.reta?.rival.vecino ?? "";

/** Lo que se ganó después con una versión vieja del juego, que sigue guardando en lo
 * de antes: entra al cajón, una sola vez. Lo que allá se haya perdido, aquí se queda.
 * → el mismo juego, si no hay nada nuevo.
 * @type {(j: Juego, coleccion: string | null) => Juego} */
export function recoge(j, coleccion) {
  if (coleccion === null || esFutura(coleccion)) return j;
  const { coleccion: c } = lee(coleccion);
  const nuevos = c.regalaron.filter((v) => !j.regalaron.includes(v));
  if (c.sigue <= j.viejo && !nuevos.length) return j;
  const llegan = listaDe([...c.ganadas, ...c.espera]).filter(
    (e) => numero(e.id) >= j.viejo,
  );
  return destraba({
    ...mete(j, llegan),
    regalaron: [...j.regalaron, ...nuevos],
    viejo: Math.max(j.viejo, c.sigue),
  });
}
