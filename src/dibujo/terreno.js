// El suelo de cualquier lugar, sobre el relieve de la física: un disco con
// detalle, y afuera una loseta que se repite. Cada lugar trae su dibujo.
import * as THREE from "three";
import { azar } from "../base/rng.js";
import { alturaPiso } from "../fisica/mundo.js";
import { lienzo, relieve, textura } from "./lienzo.js";
import { entinta, UMBRAL } from "./tinta.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G } from "./lienzo.js" */

/** Pintar cansa: cada `yield` es un buen momento para soltar la pantalla.
 * @template T
 * @typedef {Generator<void, T>} Pausado */
/** @typedef {object} Suelo
 * @property {number} repite  cuántas losetas de lado a lado; impar, para que
 *   una quede al centro
 * @property {(g: G, r: Azar) => Pausado<void>} loseta  la pinta en cm, de 0 a `LOSETA`
 * @property {(g: G, r: Azar) => Pausado<void>} circulo  pinta el disco, en cm
 *   desde el centro y encima de la loseta
 * @property {(g: G) => void} [alturas]  qué tan claro, tan levantado
 */

/** El lado de una loseta (cm). */
export const LOSETA = 55;
// El disco con detalle: radio (cm), lado de sus lienzos (px) y malla.
const DISCO = { radio: 49, px: 2048, relieve: 1024, lados: 128, anillos: 34 };
// Lo de afuera empieza donde acaba el disco: debajo de él nadie lo vería y
// costaría dibujarlo.
const LEJOS = { dentro: 48.5, lados: 96, anillos: 24, baja: -0.12, px: 1024 };
const BULTO = 5;
const PLANO = "#606060";

/** Un lienzo de `px` que se dibuja en cm, desde el centro.
 * @type {(px: number, color: string) => G} */
function enCm(px, color) {
  const g = lienzo(px);
  g.fillStyle = color;
  g.fillRect(0, 0, px, px);
  g.translate(px / 2, px / 2);
  g.scale(px / 2 / DISCO.radio, px / 2 / DISCO.radio);
  return g;
}
/** Acuesta una geometría plana sobre el hoyito.
 * @type {(g: THREE.BufferGeometry, alza?: number) => THREE.BufferGeometry} */
function amolda(g, alza = 0) {
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(i, alturaPiso(p.getX(i), p.getZ(i)) + alza);
  g.computeVertexNormals();
  return g;
}
/** @type {(g: THREE.BufferGeometry, o: THREE.MeshLambertMaterialParameters) => THREE.Mesh} */
function malla(g, o) {
  const mat = new THREE.MeshLambertMaterial(o);
  const m = new THREE.Mesh(g, entinta(mat, UMBRAL.piso));
  m.receiveShadow = true;
  return m;
}
/** @type {(s: Suelo) => Pausado<THREE.Mesh[]>} */
export function* terreno({ repite, loseta, circulo, alturas }) {
  const { px, dentro, lados, anillos, baja } = LEJOS;
  const afuera = lienzo(px);
  afuera.save();
  afuera.scale(px / LOSETA, px / LOSETA);
  yield* loseta(afuera, azar(px));
  afuera.restore();
  yield;
  const color = enCm(DISCO.px, PLANO);
  for (const x of [-1, 0, 1])
    for (const z of [-1, 0, 1])
      color.drawImage(
        afuera.canvas,
        (x - 1 / 2) * LOSETA,
        (z - 1 / 2) * LOSETA,
        LOSETA,
        LOSETA,
      );
  yield;
  yield* circulo(color, azar(DISCO.px));
  yield;
  const bulto = alturas && enCm(DISCO.relieve, PLANO);
  if (bulto) alturas(bulto);
  const { radio } = DISCO;
  const cerca = new THREE.RingGeometry(0, radio, DISCO.lados, DISCO.anillos);
  const fuera = (repite * LOSETA) / 2;
  return [
    malla(amolda(cerca), {
      map: textura(color),
      ...(bulto && { bumpMap: relieve(bulto), bumpScale: BULTO }),
    }),
    malla(amolda(new THREE.RingGeometry(dentro, fuera, lados, anillos), baja), {
      map: textura(afuera, repite),
    }),
  ];
}
