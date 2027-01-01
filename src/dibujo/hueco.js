// Dónde cae la caja del remate con tres trompos (ADR 0036): que ninguno tape lo que
// dice, visto desde donde va a quedar la cámara. Con dos la escoge `dondeCae`, en
// remate.js. Son puras cuentas: aquí no se dibuja nada.
import * as THREE from "three";
import { lista, mezcla } from "../base/num.js";
import { alturaPiso } from "../fisica/relieve.js";
import { SUBE } from "./bordo.js";
import { ojoDe, VISTA } from "./camara.js";
import { letras } from "./etiqueta.js";
import { asienta } from "./montones.js";
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Dice } from "./etiqueta.js" */

/** @typedef {{ x: number, z: number }} Lugar */
/** @typedef {{ x: number, y: number, z: number, r: number }} Bola */
/**
 * @typedef {object} Puesta  una caja y desde dónde se mira
 * @property {number[]} cm      ancho, alto y hondo, ya a su escala
 * @property {number[]} gira    cómo está girada (rad)
 * @property {Lugar} en
 * @property {{ x: number, y: number, z: number }} centro  a dónde mira la cámara
 * @property {number} ancho     medio ancho de lo que se ve (cm)
 * @property {number} aspecto
 * @property {Relieve} rel
 */

const BUSCA = {
  // Cada cuánto se prueba un lugar (cm), y cuántos puntos se miran de cada renglón.
  paso: 3,
  puntos: [9, 3],
  // Lo que se le suma a un trompo: su contorno y las líneas de aire (cm).
  aire: 1.5,
  // En cuántas bolas se parte, de la punta al cuerpo y de ahí a la cabeza.
  bolas: 4,
  // Cada cuánto se busca el piso entre la caja y el ojo (cm).
  piso: 1.5,
};
// Hasta dónde se lee, de -1 a 1 [lados, abajo, arriba]: ni bajo el marcador ni
// bajo los botones. Parado y acostado.
const SE_LEE = [
  [0.96, -0.62, 0.62],
  [0.96, -0.9, 0.9],
];
// Cuánto pesa cada estorbo. Lo escrito manda; luego, que se vea tu trompo.
const PESA = {
  encima: 1e4,
  letra: 100,
  mio: 60,
  otro: 6,
  carton: 1,
  lejos: 0.2,
};
/** Las de la caja, por si no hubo más remedio que tapar algo. */
const ESQUINAS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];

/** El trompo en bolas: así se sabe qué tapa, aunque esté acostado.
 * @type {(t: Trompo, aire?: number) => Bola[]} */
export function bolasDe({ pos, eje, forma }, aire = 0) {
  const { esferas, cm } = forma;
  return [0, 1].flatMap((i) => {
    const [a, b] = [esferas[i], esferas[i + 1]];
    return lista(BUSCA.bolas, (k) => {
      const parte = (k + i) / (BUSCA.bolas - 1 + i);
      const z = mezcla(a.z, b.z, parte) - cm;
      return {
        x: pos.x + eje.x * z,
        y: pos.y + eje.y * z,
        z: pos.z + eje.z * z,
        r: mezcla(a.r, b.r, parte) + aire,
      };
    });
  });
}

/** Si la bola queda entre el ojo y ese punto.
 * @type {(ojo: THREE.Vector3, p: THREE.Vector3, b: Bola) => boolean} */
function estorba(ojo, p, b) {
  const [x, y, z] = [p.x - ojo.x, p.y - ojo.y, p.z - ojo.z];
  const [u, v, w] = [b.x - ojo.x, b.y - ojo.y, b.z - ojo.z];
  const largo = x * x + y * y + z * z;
  const k = (u * x + v * y + w * z) / largo;
  if (k <= 0 || k >= 1) return false;
  const [i, j, q] = [u - k * x, v - k * y, w - k * z];
  return i * i + j * j + q * q < b.r * b.r;
}

/** Si el bordo o un montón quedan entre el ojo y ese punto.
 * @type {(ojo: THREE.Vector3, p: THREE.Vector3, rel: Relieve) => boolean} */
function bajoTierra(ojo, p, rel) {
  const [x, y, z] = [ojo.x - p.x, ojo.y - p.y, ojo.z - p.z];
  const paso = BUSCA.piso / Math.hypot(x, z);
  const radio = rel.bordo?.radio ?? Infinity;
  for (let k = paso; k < 1; k += paso) {
    const [a, b] = [p.x + k * x, p.z + k * z];
    const fuera = Math.hypot(a, b) > radio;
    const alto = alturaPiso(a, b, rel) + (fuera ? SUBE : 0);
    if (p.y + k * y < alto) return true;
    // Más allá del bordo ya no hay nada que tape.
    if (fuera) return false;
  }
  return false;
}

/** La caja en el ruedo y su cámara. @param {Puesta} p */
function monta({ cm, gira, en, centro, ancho, aspecto, rel }) {
  const [w, h, d] = cm;
  const caja = new THREE.Object3D();
  caja.position.set(en.x, asienta(en, [w, d], rel), en.z);
  caja.rotation.set(gira[0], gira[1], 0);
  caja.updateMatrixWorld();
  const cam = new THREE.PerspectiveCamera(VISTA.fov, aspecto);
  const { x, y, z } = ojoDe({ ...centro, ancho, sube: 0 }, aspecto);
  cam.position.set(x, y, z);
  cam.lookAt(centro.x, centro.y, centro.z);
  cam.updateMatrixWorld();
  /** Un punto de la cara, en partes de la etiqueta.
   * @type {(u: number, v: number) => THREE.Vector3} */
  const cara = (u, v) =>
    new THREE.Vector3((u - 1 / 2) * w, (1 - v) * h, d / 2).applyMatrix4(
      caja.matrixWorld,
    );
  return { caja, cam, cara };
}
/** Los puntos de lo escrito. @type {(d: Dice) => number[][]} */
function escrito(d) {
  const [n, m] = BUSCA.puntos;
  return letras(d).flatMap(([x, y, w, h]) =>
    lista(n * m, (i) => [
      x + (w * (i % n)) / (n - 1),
      y + (h * Math.floor(i / n)) / (m - 1),
    ]),
  );
}
/** Cuántos puntos de lo escrito no se leen: porque algo los tapa, o porque
 * caen fuera de donde se lee. `aire`: lo que se infla cada trompo (cm).
 * @type {(p: Puesta, d: Dice, trompos: Trompo[], aire?: number) => { tapados: number, fuera: number }} */
export function seLee(p, d, trompos, aire = 0) {
  const { cam, cara } = monta(p);
  const bolas = trompos.flatMap((t) => bolasDe(t, aire));
  const [lados, abajo, arriba] = SE_LEE[VISTA.como(p.aspecto)];
  let [tapados, fuera] = [0, 0];
  for (const [u, v] of escrito(d)) {
    const q = cara(u, v);
    const tapa =
      bolas.some((b) => estorba(cam.position, q, b)) ||
      bajoTierra(cam.position, q, p.rel);
    if (tapa) tapados++;
    q.project(cam);
    if (Math.abs(q.x) > lados || q.y < abajo || q.y > arriba) fuera++;
  }
  return { tapados, fuera };
}

/** Si ese trompo se ve: ni detrás de la caja, ni bajo el marcador o los botones.
 * @type {(p: Puesta, t: Trompo) => boolean} */
export function seVe(p, t) {
  const [w, h, d] = p.cm;
  const { caja, cam } = monta(p);
  const ojo = caja.worldToLocal(cam.position.clone());
  const q = caja.worldToLocal(new THREE.Vector3(t.pos.x, t.pos.y, t.pos.z));
  // Por dónde de la cara de la caja pasa la vista hacia él.
  const k = (d / 2 - ojo.z) / (q.z - ojo.z);
  const [x, y] = [mezcla(ojo.x, q.x, k), mezcla(ojo.y, q.y, k)];
  if (k > 0 && k < 1 && Math.abs(x) < w / 2 && y < h) return false;
  q.set(t.pos.x, t.pos.y, t.pos.z).project(cam);
  const [lados, abajo, arriba] = SE_LEE[VISTA.como(p.aspecto)];
  return Math.abs(q.x) < lados && q.y > abajo && q.y < arriba;
}

/** El mejor lugar para la caja. `puesta`: cómo queda y desde dónde se vería si cae
 * ahí; `tope`: hasta dónde llega el ruedo (cm); `mio`: junto a cuál va.
 * @type {(on: { puesta: (en: Lugar) => Puesta, dice: Dice, trompos: Trompo[], mio: Lugar, tope: number }) => Lugar} */
export function hueco({ puesta, dice, trompos, mio, tope }) {
  const esMio = trompos.map((t) => t.pos.x === mio.x && t.pos.z === mio.z);
  /** Lo que estorba esa caja, sin contar lo escrito. @type {(p: Puesta) => number} */
  function estorbos(p) {
    const [w, h, d] = p.cm;
    const { caja, cam, cara } = monta(p);
    let mal = PESA.lejos * Math.hypot(p.en.x - mio.x, p.en.z - mio.z);
    trompos.forEach((t, i) => {
      const bolas = bolasDe(t, BUSCA.aire);
      const pesa = esMio[i] ? PESA.mio : PESA.otro;
      const q = new THREE.Vector3();
      let encima = false;
      for (const b of bolas) {
        q.set(b.x, b.y, b.z);
        caja.worldToLocal(q);
        const [dx, dz] = [Math.abs(q.x) - w / 2, Math.abs(q.z) - d / 2];
        encima ||= q.y < h + b.r && Math.max(dx, dz) < b.r;
      }
      if (encima) mal += PESA.encima;
      if (!seVe(p, t)) mal += pesa;
      for (const [u, v] of ESQUINAS)
        if (bolas.some((b) => estorba(cam.position, cara(u, v), b)))
          mal += PESA.carton;
    });
    return mal;
  }
  let mejor = { x: 0, z: 0, mal: Infinity };
  const n = Math.floor(tope / BUSCA.paso);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const en = { x: i * BUSCA.paso, z: j * BUSCA.paso };
      const p = puesta(en);
      // La esquina de más afuera se tiene que quedar adentro.
      const x = Math.abs(en.x) + p.cm[0] / 2;
      const z = Math.abs(en.z) + p.cm[2] / 2;
      if (Math.hypot(x, z) > tope) continue;
      let mal = estorbos(p);
      if (mal >= mejor.mal) continue;
      const { tapados, fuera } = seLee(p, dice, trompos, BUSCA.aire);
      mal += PESA.letra * (tapados + fuera);
      if (mal < mejor.mal) mejor = { ...en, mal };
    }
  return { x: mejor.x, z: mejor.z };
}
