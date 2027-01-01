// El suelo de cualquier lugar, sobre el relieve de la física: un disco con
// detalle, y afuera una loseta que se repite. Cada lugar trae su dibujo.
import * as THREE from "three";
import { azar } from "../base/rng.js";
import { alturaPiso } from "../fisica/mundo.js";
import { ALTURA } from "../piezas/tintas.js";
import { lienzo, textura } from "./lienzo.js";
import { entinta, UMBRAL } from "./tinta.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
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
 */

/** El lado de una loseta (cm). */
export const LOSETA = 55;
// El disco con detalle: radio (cm), lado de su lienzo (px) y malla.
const DISCO = { radio: 49, px: 2048, lados: 128, anillos: 34 };
// Lo de afuera empieza donde acaba el disco: debajo de él nadie lo vería y
// costaría dibujarlo.
const LEJOS = {
  dentro: 48.5,
  libra: 10,
  dentroDelFilo: 0.9999,
  lados: 96,
  anillos: 24,
  baja: -0.12,
  px: 1024,
};

/** Un lienzo de `px` que se dibuja en cm, desde el centro.
 * @type {(px: number, color: string, radio: number) => G} */
function enCm(px, color, radio) {
  const g = lienzo(px);
  g.fillStyle = color;
  g.fillRect(0, 0, px, px);
  g.translate(px / 2, px / 2);
  g.scale(px / 2 / radio, px / 2 / radio);
  return g;
}
/** Acuesta una geometría plana sobre el hoyito.
 * @type {(g: THREE.BufferGeometry, rel: Relieve, alza?: number, abajo?: number) => THREE.BufferGeometry} */
function amolda(g, rel, alza = 0, abajo) {
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  // La última vuelta cae justo en el filo: una nada adentro, para que no se vaya
  // al fondo por redondeo.
  const k = LEJOS.dentroDelFilo;
  for (let i = 0; i < p.count; i++)
    p.setY(i, (abajo ?? alturaPiso(p.getX(i) * k, p.getZ(i) * k, rel)) + alza);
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
/** Donde se acaba el piso, el disco llega al filo y lo de afuera queda abajo.
 * @type {(s: Suelo, rel: Relieve) => Pausado<THREE.Mesh[]>} */
export function* terreno({ repite, loseta, circulo }, rel) {
  const { px, lados, anillos, baja } = LEJOS;
  const { radio, dentro } = rel.filo
    ? { radio: rel.filo.radio, dentro: LEJOS.libra }
    : { radio: DISCO.radio, dentro: LEJOS.dentro };
  const afuera = lienzo(px);
  afuera.save();
  afuera.scale(px / LOSETA, px / LOSETA);
  yield* loseta(afuera, azar(px));
  afuera.restore();
  yield;
  const color = enCm(DISCO.px, ALTURA.plano, radio);
  for (const x of rel.filo ? [] : [-1, 0, 1])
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
  // Los montones van en su propia malla, más fina (montones.js).
  const liso = { ...rel, montones: null };
  const cerca = new THREE.RingGeometry(0, radio, DISCO.lados, DISCO.anillos);
  const fuera = (repite * LOSETA) / 2;
  return [
    malla(amolda(cerca, liso), {
      map: textura(color),
    }),
    malla(
      amolda(
        new THREE.RingGeometry(dentro, fuera, lados, anillos),
        liso,
        baja,
        rel.filo ? -rel.filo.hondo : undefined,
      ),
      {
        map: textura(afuera, repite),
      },
    ),
  ];
}
