// Los montones del ruedo (ADR 0033): cada uno es su propia malla, fina, justo a
// la altura que pisa la física. Cómo se pintan lo dice el lugar.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { entre } from "../base/num.js";
import { azar } from "../base/rng.js";
import { alturaPiso, pendiente } from "../fisica/relieve.js";
import { lienzo, textura } from "./lienzo.js";
import { entinta, UMBRAL } from "./tinta.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Monton, Relieve } from "../fisica/relieve.js" */
/** @import { G } from "./lienzo.js" */
/** @import { Pausado } from "./terreno.js" */

/** Pinta uno, en cm desde su cima; lo que no pinta deja ver el piso.
 * @typedef {(g: G, r: Azar, radio: number) => void} PintaMonton */

const MALLA = { anillos: 16, lados: 56, px: 512, alza: 0.03, semilla: 33 };
/** Hasta dónde llega lo pintado, en partes de su radio. */
export const REGADO = 1.4;
// La luz lo ve más parado de lo que está: si no, desde arriba parece mancha.
const EMPINA = 1.9;
// Lo menos pintado que esto se recorta.
const CORTE = 0.5;

/** @type {(m: Monton, rel: Relieve, i: number, n: number) => THREE.BufferGeometry} */
function forma(m, rel, i, n) {
  const radio = m.radio * REGADO;
  const g = new THREE.RingGeometry(0, radio, MALLA.lados, MALLA.anillos);
  g.rotateX(-Math.PI / 2);
  const { position: p, normal, uv } = g.attributes;
  const v = new THREE.Vector3();
  for (let k = 0; k < p.count; k++) {
    const [x, z] = [p.getX(k) + m.x, p.getZ(k) + m.z];
    p.setXYZ(k, x, alturaPiso(x, z, rel) + MALLA.alza, z);
    const q = pendiente(x, z, rel);
    v.set(-q.x * EMPINA, 1, -q.z * EMPINA).normalize();
    normal.setXYZ(k, v.x, v.y, v.z);
    // Los dibujos van en fila, en el mismo lienzo.
    uv.setX(k, (uv.getX(k) + i) / n);
  }
  return g;
}
/** A qué altura se asienta ahí algo de ese ancho y hondo (cm): sobre lo más alto
 * que le quede debajo, para que un montón no lo atraviese.
 * @type {(p: { x: number, z: number }, mide: number[], rel: Relieve) => number} */
export function asienta({ x, z }, [ancho, hondo], rel) {
  const [w, d] = [ancho / 2, hondo / 2];
  const debajo = (rel.montones ?? []).map((m) =>
    alturaPiso(entre(m.x, x - w, x + w), entre(m.z, z - d, z + d), rel),
  );
  return Math.max(alturaPiso(x, z, rel), ...debajo);
}
/** Todos en una sola malla. @type {(montones: Monton[], rel: Relieve, pinta: PintaMonton) => Pausado<THREE.Mesh>} */
export function* ponMontones(montones, rel, pinta) {
  const { px, semilla } = MALLA;
  const n = montones.length;
  const g = lienzo(px * n, px);
  const r = azar(semilla);
  for (const [i, m] of montones.entries()) {
    const escala = px / 2 / (m.radio * REGADO);
    g.save();
    g.beginPath();
    g.rect(px * i, 0, px, px);
    g.clip();
    g.translate(px * (i + 1 / 2), px / 2);
    g.scale(escala, escala);
    pinta(g, r, m.radio);
    g.restore();
    yield;
  }
  const mat = new THREE.MeshLambertMaterial({
    map: textura(g),
    alphaTest: CORTE,
  });
  const malla = new THREE.Mesh(
    mergeGeometries(montones.map((m, i) => forma(m, rel, i, n))),
    entinta(mat, UMBRAL.piso),
  );
  malla.receiveShadow = true;
  return malla;
}
