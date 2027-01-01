// La puntería de la picada (ADR 0018): con la marca puesta en el cuerpo del
// rival se apunta a él, no al piso que tapa. Solo depende de dónde está la marca.
import { mezcla, rampa } from "../base/num.js";
import { largo, mas, menos, punto } from "../base/vec.js";
import { alturaPiso } from "../fisica/mundo.js";
import { otros } from "./rival.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Ronda } from "./ronda.js" */

// Del centro del cuerpo hasta esta parte de su radio se apunta a su eje; de ahí
// a la orilla se va soltando, para que la diana no brinque.
const LLENO = 0.6;

/** @typedef {{ x: number, z: number }} Lugar  un punto del piso (cm) */
/** @typedef {{ de: Vec, hacia: Vec }} Linea  del ojo a la marca; `hacia`, unitario */

/** A qué distancia del cuerpo pasa la línea (cm) y qué tan encima: 1 de `LLENO`
 * hacia adentro, 0 en la orilla. Mientras vuela no cuenta: su cuerpo ya no dice dónde está en el piso.
 * @type {(t: Trompo, l: Linea, relieve: Relieve) => { lejos: number, k: number }} */
function encima({ pos, forma }, { de, hacia }, relieve) {
  const [, panza] = forma.esferas;
  // Parado aunque bambolee: si no, la diana temblaría con él.
  const centro = mas(pos, { x: 0, y: panza.z - forma.cm, z: 0 });
  const a = menos(centro, de);
  const lejos = largo(mas(a, hacia, -punto(a, hacia)));
  const alto = pos.y - forma.cm - alturaPiso(pos.x, pos.z, relieve);
  const k =
    (1 - rampa(lejos, LLENO * panza.r, panza.r)) *
    (1 - rampa(alto, 0, panza.r));
  return { lejos, k };
}
/** Dónde cae la picada del lado i con la marca en `piso`, vista por `linea`. Si
 * hay varios rivales, ayuda con el que tenga más cerca de donde apunta.
 * @type {(r: Ronda, i: number, piso: Lugar, linea: Linea) => Lugar} */
export function apunta(r, i, piso, linea) {
  const [cerca] = otros(r, i)
    .map((j) => r.lados[j].trompo)
    .filter((t) => t.dentro)
    .map((t) => ({ pos: t.pos, ...encima(t, linea, r.mundo.relieve) }))
    .sort((a, b) => b.k - a.k || a.lejos - b.lejos);
  if (!cerca) return { x: piso.x, z: piso.z };
  const { pos, k } = cerca;
  return { x: mezcla(piso.x, pos.x, k), z: mezcla(piso.z, pos.z, k) };
}
