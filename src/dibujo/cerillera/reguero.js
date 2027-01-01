// Muchas copias de una figurita plana con su orilla de tinta: chispas, humo y
// rayas. Son dos dibujos por cuadro, haya las que haya.
import * as THREE from "three";
import { tinta } from "../../piezas/tintas.js";

/** @typedef {{ x: number, y: number, z?: number, gira?: number, largo: number, ancho: number, color?: THREE.Color }} Copia */
/**
 * @param {THREE.BufferGeometry} figura  acostada, de tamaño 1
 * @param {number} cuantas
 * @param {{ orilla: number, orden: number, encima?: boolean }} o  `orilla`: lo que
 *   asoma la tinta (cm); en 0, sin ella. `encima`: nada lo tapa
 */
export function reguero(figura, cuantas, { orilla, orden, encima = true }) {
  const grupo = new THREE.Group();
  /** @type {(color: string | null, i: number) => THREE.InstancedMesh} */
  const capa = (color, i) => {
    const m = new THREE.InstancedMesh(
      figura,
      new THREE.MeshBasicMaterial({
        toneMapped: false,
        transparent: true,
        depthTest: !encima,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      cuantas,
    );
    if (color) m.material.color.set(color);
    m.frustumCulled = false;
    m.renderOrder = orden + i;
    grupo.add(m);
    return m;
  };
  const filo = orilla ? capa(tinta.base, 0) : null;
  const cuerpo = capa(null, 1);
  const o = new THREE.Object3D();
  const blanco = new THREE.Color();
  // Con color desde el principio: si no, el programa cambia al primero.
  for (let i = 0; i < cuantas; i++) cuerpo.setColorAt(i, blanco);
  /** @type {(m: THREE.InstancedMesh, i: number, c: Copia, mas: number) => void} */
  function pon(m, i, { x, y, z = 0, gira = 0, largo, ancho }, mas) {
    const si = largo > 0 && ancho > 0;
    o.position.set(x, y, z);
    o.rotation.z = gira;
    o.scale.set(si ? largo + mas : 0, si ? ancho + mas : 0, 1);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.instanceMatrix.needsUpdate = true;
  }
  const nada = { x: 0, y: 0, largo: 0, ancho: 0 };
  /** @type {(i: number, c?: Copia) => void} */
  function copia(i, c = nada) {
    if (filo) pon(filo, i, c, 2 * orilla);
    pon(cuerpo, i, c, 0);
    if (!c.color || !cuerpo.instanceColor) return;
    cuerpo.setColorAt(i, c.color);
    cuerpo.instanceColor.needsUpdate = true;
  }
  for (let i = 0; i < cuantas; i++) copia(i);
  return { grupo, copia };
}
