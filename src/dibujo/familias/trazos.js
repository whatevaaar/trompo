// Lo que comparten los dibujos de las familias: figuras recortadas con su tinta,
// puntos de semitono y cerdas de brocha.
import { lista } from "../../base/num.js";
import { rango } from "../../base/rng.js";
import { disco, polar, VUELTA } from "../lienzo.js";
import { trazo } from "../plumilla.js";
/** @import { Azar } from "../../base/rng.js" */
/** @import { G, P } from "../lienzo.js" */

/** El contorno (px) y cuánto se corre la sombra maciza. */
const TINTADO = { grueso: 9, corre: 0 };
const BROCHA = { pasos: 9, mece: 0.05, w: [0.1, 0.24], sale: [0.35, 1] };
const PASOS = 24;

/** Una figura recortada: sombra maciza, contorno de tinta y su color encima.
 * @type {(g: G, d: string | Path2D, color: string, tinta: string, o?: { grueso?: number, corre?: number }) => void} */
export function recorte(g, d, color, tinta, o = {}) {
  const { grueso, corre } = { ...TINTADO, ...o };
  const p = d instanceof Path2D ? d : new Path2D(d);
  g.fillStyle = g.strokeStyle = tinta;
  g.lineWidth = 2 * grueso;
  for (const x of corre ? [corre, 0] : [0]) {
    g.save();
    g.translate(x, x);
    g.stroke(p);
    g.fill(p);
    g.restore();
  }
  g.fillStyle = color;
  g.fill(p);
}
/** Lo mismo de un lado y del otro del eje. @type {(g: G, pinta: () => void) => void} */
export function espejo(g, pinta) {
  for (const lado of [1, -1]) {
    g.save();
    g.scale(lado, 1);
    pinta();
    g.restore();
  }
}
/** Dibuja alrededor de un punto. @type {(g: G, x: number, y: number, a: number, pinta: () => void) => void} */
export function en(g, x, y, a, pinta) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  pinta();
  g.restore();
}
/** Un arco grueso y parejo. @type {(g: G, q: number, desde: number, hasta: number, w: number, color: string, punta?: CanvasLineCap) => void} */
export function arco(g, q, desde, hasta, w, color, punta = "butt") {
  g.save();
  g.lineCap = punta;
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.arc(0, 0, q, desde, hasta);
  g.stroke();
  g.restore();
}
/** Un arco con mano: empieza y acaba en punta.
 * @type {(g: G, q: number, desde: number, hasta: number, w: number, color: string) => void} */
export const arcoDePluma = (g, q, desde, hasta, w, color) =>
  trazo(
    g,
    lista(PASOS + 1, (i) => polar(q, desde + ((hasta - desde) * i) / PASOS)),
    w,
    color,
  );
/** Hileras de puntos alrededor, que se van haciendo chicos hacia adentro.
 * @type {(g: G, o: { q: number, filas: number, paso: number, radio: number }, color: string) => void} */
export function puntos(g, { q, filas, paso, radio }, color) {
  const n = Math.round((VUELTA * q) / paso);
  for (let f = 0; f < filas; f++)
    for (let i = 0; i < n; i++) {
      const [x, y] = polar(
        q - (f * paso) / 2,
        ((i + (f % 2) / 2) * VUELTA) / n,
      );
      disco(g, x, y, radio * (1 - f / filas), color);
    }
}
/** Donde la brocha se levanta: cerdas que se van quedando sin pintura, de (0, 0)
 * hacia la derecha y de `alto` a lo ancho.
 * @type {(g: G, r: Azar, alto: number, largo: number, color: string) => void} */
export function cerdas(g, r, alto, largo, color) {
  const { pasos, mece, w, sale } = BROCHA;
  for (let i = 0; i < pasos; i++) {
    const y = ((i + 1 / 2) / pasos - 1 / 2) * alto;
    const va = largo * rango(r, sale);
    const sube = alto * rango(r, [-mece, mece]);
    /** @type {P[]} */
    const pts = [
      [-va, y],
      [0, y],
      [va / 2, y + sube / 2],
      [va, y + sube],
    ];
    trazo(g, pts, alto * rango(r, w), color);
  }
}
