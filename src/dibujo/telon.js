// El fondo de un lugar: una pared pintada detrás del círculo. Se dibuja en cm,
// con el origen abajo y al centro; hacia arriba, `y` es negativa.
import * as THREE from "three";
import { alturaPiso } from "../fisica/mundo.js";
import { TINTA } from "../piezas/tintas.js";
import { disco, lienzo, textura } from "./lienzo.js";
import { entinta, UMBRAL } from "./tinta.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { G } from "./lienzo.js" */
/** @import { Pausado } from "./terreno.js" */

export const TELON = {
  ancho: 350,
  alto: 48,
  px: [3072, 421],
  z: -62,
  lejos: { z: -200, k: 2.4 },
};
/** Gruesos de la tinta (cm). */
export const TINTERO = { hilo: 0.25, fino: 0.33, medio: 0.42, grueso: 0.6 };

/** @typedef {(g: G, r: Azar) => Pausado<void>} PintaTelon */

/** Una figura con su contorno. `d` es un trazo de SVG, en las unidades del
 * lienzo; sin color, solo el contorno.
 * @type {(g: G, d: string | Path2D, color: string | null, w?: number, tinta?: string) => void} */
export function sello(g, d, color, w = TINTERO.medio, tinta = TINTA) {
  const p = typeof d === "string" ? new Path2D(d) : d;
  if (color) {
    g.fillStyle = color;
    g.fill(p);
  }
  if (!w) return;
  g.strokeStyle = tinta;
  g.lineWidth = w;
  g.stroke(p);
}
/** Lo mismo, puesto en otro lado y a otra escala.
 * @type {(g: G, x: number, y: number, k: number, pinta: () => void) => void} */
export function en(g, x, y, k, pinta) {
  g.save();
  g.translate(x, y);
  g.scale(k, Math.abs(k));
  pinta();
  g.restore();
}
/** Puntos de imprenta que se achican al subir, de `y` a `y - alto`.
 * @type {(g: G, caja: number[], paso: number, color: string) => void} */
export function puntos(g, [x, y, ancho, alto], paso, color) {
  const filas = Math.floor(alto / paso);
  for (let f = 0; f <= filas; f++)
    for (let c = 0; c * paso < ancho; c++) {
      const q = (paso / 2) * (1 - f / filas);
      disco(g, x + (c + (f % 2) / 2) * paso, y - f * paso, q, color);
    }
}
/** Donde se acaba el piso, el fondo va desde la calle, más lejos y más grande.
 * @type {(g: G, rel: Relieve) => THREE.Mesh} */
export function telon(g, rel) {
  const { ancho, alto } = TELON;
  const { z, k } = rel.filo ? TELON.lejos : { z: TELON.z, k: 1 };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho, alto),
    entinta(new THREE.MeshLambertMaterial({ map: textura(g) }), UMBRAL.mate),
  );
  m.position.set(0, alturaPiso(0, z, rel) + (alto * k) / 2, z);
  m.scale.setScalar(k);
  m.receiveShadow = true;
  return m;
}
/** @type {() => G} */
export function lienzoTelon() {
  const [w, h] = TELON.px;
  const g = lienzo(w, h);
  g.translate(w / 2, h);
  g.scale(w / TELON.ancho, h / TELON.alto);
  return g;
}
