// Dónde cae la pintura de una familia (ADR 0040). Un solo lienzo trae dos dibujos:
// el lado, con las medidas de siempre, y la planta, lo que se ve desde arriba. La
// cabeza y el hombro leen la planta; de ahí para abajo, el lado. El cuerpo es el
// mismo de todos: aquí solo cambia qué pedazo de pintura le toca a cada punto.
import { mezcla, rampa } from "../../base/num.js";
import { TEX } from "../pintura.js";
import { tornea } from "../torno.js";
/** @import * as THREE from "three" */
/** @import { Forma } from "../../piezas/catalogo.js" */
/** @import { Molde } from "../dano.js" */
/** @import { P } from "../lienzo.js" */

/** La planta: su lado y su radio (px). Abajo queda el frente, donde va un nombre;
 * el de atrás, arriba. */
export const PLANTA = { lado: 1024, radio: 490 };
export const ATLAS = { ancho: TEX.ancho, alto: TEX.alto + PLANTA.lado };
/** Dónde acaba la planta y empieza el lado (px del lado): justo sobre el nombre. */
export const HOMBRO = 150;
/** Hasta dónde llega la cabeza en la planta, en partes de su radio. Es igual en
 * todos los armados: el dibujo se acomoda a la pieza, y no al revés. */
export const CABEZA = 0.5;
// Los dos primeros puntos de una cabeza son su cuello.
const CUELLO = 2;
// Lo poco del hombro que queda debajo de la cabeza.
const METIDO = 0.04;

/** Dónde cae en el lienzo un punto: con `q`, en la planta, a esa parte de su radio;
 * si es `null`, en el lado. `u`, su vuelta; `t`, su altura.
 * @type {(q: number | null, u: number, t: number) => P} */
export function enLienzo(q, u, t) {
  if (q === null) return [u, 1 - ((1 - t) * TEX.alto) / ATLAS.alto];
  const medio = PLANTA.lado / 2;
  const a = u * 2 * Math.PI;
  const x = medio + q * PLANTA.radio * Math.cos(a);
  const y = TEX.alto + medio - q * PLANTA.radio * Math.sin(a);
  return [x / ATLAS.ancho, 1 - y / ATLAS.alto];
}
/** Le da a cada punto del perfil su lugar en el lienzo.
 * @type {(g: THREE.LatheGeometry, qs: (number | null)[]) => THREE.LatheGeometry} */
function acomoda(g, qs) {
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = enLienzo(qs[i % qs.length], uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  return g;
}
/** Parte el perfil a esa altura: ahí quedan dos puntos en el mismo lugar, uno para
 * cada dibujo. @type {(pts: P[]) => { pts: P[], corte: number }} */
function parte(pts) {
  const hasta = [0];
  for (const [i, [r, y]] of pts.slice(1).entries())
    hasta.push(hasta[i] + Math.hypot(r - pts[i][0], y - pts[i][1]));
  const largo = hasta[hasta.length - 1];
  const s = largo * (1 - HOMBRO / TEX.alto);
  const i = hasta.findIndex((v) => v > s);
  const k = rampa(s, hasta[i - 1], hasta[i]);
  const [[ar, ay], [br, by]] = [pts[i - 1], pts[i]];
  /** @type {P} */
  const en = [mezcla(ar, br, k), mezcla(ay, by, k)];
  return { pts: [...pts.slice(0, i), en, en, ...pts.slice(i)], corte: i };
}
/** El perfil del cuerpo y dónde lee la planta cada punto.
 * @type {(perfil: P[], f: Forma) => { pts: P[], corte: number, qs: (number | null)[] }} */
function deCuerpo(perfil, { cara }) {
  const { pts, corte } = parte(perfil);
  const orilla = pts[corte][0];
  const qs = pts.map(([r], i) => {
    if (i <= corte) return null;
    const q = CABEZA + ((1 - CABEZA) * (r - cara.r)) / (orilla - cara.r);
    return Math.max(CABEZA - METIDO, q);
  });
  return { pts, corte, qs };
}
/** @type {(pts: P[], f: Forma) => number[]} */
const deCabeza = (pts, { cara }) =>
  pts.map(([r], i) => (i < CUELLO ? CABEZA : (CABEZA * r) / cara.r));
/** Lo mismo que se moldea, para quien lo talle (ADR 0030).
 * @type {Record<"cuerpo" | "cabeza", (pts: P[], f: Forma) => Molde>} */
export const MOLDE = {
  cuerpo: (pts, f) => ({ ...deCuerpo(pts, f), en: enLienzo }),
  cabeza: (pts, f) => ({ pts, qs: deCabeza(pts, f), en: enLienzo }),
};
/** @type {(pts: P[], f: Forma) => THREE.LatheGeometry} */
export function moldeaCuerpo(perfil, f) {
  const { pts, corte, qs } = deCuerpo(perfil, f);
  const g = tornea(pts);
  const { normal } = g.attributes;
  // Los dos puntos del corte miran igual: si no, se ve el doblez.
  for (let i = corte; i < normal.count; i += pts.length)
    normal
      .setXYZ(
        i,
        ...sumadas(
          [normal.getX(i), normal.getY(i), normal.getZ(i)],
          [normal.getX(i + 1), normal.getY(i + 1), normal.getZ(i + 1)],
        ),
      )
      .setXYZ(i + 1, normal.getX(i), normal.getY(i), normal.getZ(i));
  return acomoda(g, qs);
}
/** @type {(a: number[], b: number[]) => [number, number, number]} */
function sumadas(a, b) {
  const [x, y, z] = a.map((v, i) => v + b[i]);
  const largo = Math.hypot(x, y, z) || 1;
  return [x / largo, y / largo, z / largo];
}
/** @type {(pts: P[], f: Forma) => THREE.LatheGeometry} */
export const moldeaCabeza = (pts, f) => acomoda(tornea(pts), deCabeza(pts, f));
