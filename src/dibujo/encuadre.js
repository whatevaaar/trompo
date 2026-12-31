// Dónde queda algo de la escena en la pantalla. Para los recorridos.
import * as THREE from "three";
/** @import { Vec } from "../base/vec.js" */

/** El rectángulo (px) que encierra esos puntos, de la altura `desde` para
 * abajo; `null`, si ahí no hay nada.
 * @type {(puntos: Vec[], cam: THREE.Camera, w: number, h: number, desde?: number) => { left: number, right: number, top: number, bottom: number } | null} */
export function encuadra(puntos, cam, w, h, desde = -Infinity) {
  const en = puntos
    .map(({ x, y, z }) => {
      const p = new THREE.Vector3(x, y, z).project(cam);
      return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
    })
    .filter((p) => p.y >= desde);
  if (!en.length) return null;
  const xs = en.map((p) => p.x);
  const ys = en.map((p) => p.y);
  /** @type {(v: number[], cual: (a: number, b: number) => number) => number} */
  const orilla = (v, cual) => v.reduce((a, b) => cual(a, b), v[0]);
  return {
    left: orilla(xs, Math.min),
    right: orilla(xs, Math.max),
    top: orilla(ys, Math.min),
    bottom: orilla(ys, Math.max),
  };
}
/** Todas las puntas de las mallas que se ven.
 * @type {(o: THREE.Object3D) => Vec[]} */
export function puntas(o) {
  /** @type {Vec[]} */
  const todas = [];
  o.updateWorldMatrix(true, true);
  o.traverseVisible((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const p = m.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++)
      todas.push(
        new THREE.Vector3()
          .fromBufferAttribute(p, i)
          .applyMatrix4(m.matrixWorld),
      );
  });
  return todas;
}
