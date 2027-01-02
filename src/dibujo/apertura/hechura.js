// Con qué se arma la apertura: caras pintadas con su contorno y mecates.
import * as THREE from "three";
import { lienzo, textura } from "../lienzo.js";
import { GRUESO, UMBRAL, delinea, entinta } from "../tinta.js";
/** @import { Dibuja } from "../cerillera/cosas.js" */

/** Lo pintado a mano, en un material mate. `px`: por cm.
 * @type {(w: number, h: number, dibuja: Dibuja, px?: number) => THREE.MeshLambertMaterial} */
export function pintado(w, h, dibuja, px = 48) {
  const g = lienzo(Math.round(w * px), Math.round(h * px));
  g.scale(px, px);
  dibuja(g, w, h);
  return entinta(
    new THREE.MeshLambertMaterial({ map: textura(g) }),
    UMBRAL.mate,
  );
}
/** @type {(color: string) => THREE.MeshLambertMaterial} */
export const liso = (color) =>
  entinta(new THREE.MeshLambertMaterial({ color }), UMBRAL.mate);

/** Una tabla, un cartón: con su sombra y su contorno.
 * @type {(medidas: number[], m: THREE.Material | THREE.Material[], en: number[], grueso?: number) => THREE.Group} */
export function tablon([w, h, d], m, [x, y, z], grueso = GRUESO.cosa) {
  const g = new THREE.Group();
  const malla = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  malla.castShadow = malla.receiveShadow = true;
  g.add(malla);
  delinea(malla, grueso, "caja");
  g.position.set(x, y, z);
  return g;
}
/** Una hoja que recibe sombra. @type {(w: number, h: number, m: THREE.Material) => THREE.Mesh} */
export function hoja(w, h, m) {
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  malla.receiveShadow = true;
  return malla;
}
const CORDEL = { radio: 0.27, lados: 8, paso: 1.1, tramos: 3 };
/** La forma de un mecate que pasa por esos puntos, con la trama pareja.
 * @type {(pts: number[][], cerrado?: boolean) => THREE.BufferGeometry} */
export function cordel(pts, cerrado = false) {
  const curva = new THREE.CatmullRomCurve3(
    pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    cerrado,
    "centripetal",
  );
  const largo = curva.getLength();
  const { radio, lados, paso, tramos } = CORDEL;
  const n = Math.ceil(largo * tramos);
  const g = new THREE.TubeGeometry(curva, n, radio, lados, cerrado);
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getY(i), (uv.getX(i) * largo) / paso);
  return g;
}
/** Suelta lo que se armó. @type {(o: THREE.Object3D) => void} */
export function suelta(o) {
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    m.geometry.dispose();
    for (const q of [m.material].flat()) {
      q.map?.dispose();
      q.dispose();
    }
  });
}
