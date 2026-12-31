// La tinta que oscurece la caja cuando se mira un trompo de cerca: un plano
// entre los dos, siempre de cara a la cámara.
import * as THREE from "three";
import { mezcla } from "../base/num.js";
import { TINTA } from "../piezas/tintas.js";

const VELO = { opaco: 0.62, detras: 8, lado: 400, rapido: 9 };
// Menos que esto ya no se ve.
const NADA = 0.01;

/** @type {(cam: THREE.Camera, calma: boolean) => { malla: THREE.Mesh, avanza: (dt: number, tras: THREE.Vector3 | null, escala: number) => void }} */
export function velo(cam, calma) {
  const material = new THREE.MeshBasicMaterial({
    color: TINTA,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const plano = new THREE.PlaneGeometry(VELO.lado, VELO.lado);
  const malla = new THREE.Mesh(plano, material);
  malla.visible = false;
  let lejos = 0;
  return {
    malla,
    /** Va detrás de `tras`, a esa escala; sin nadie, se quita. */
    avanza(dt, tras, escala) {
      const k = calma ? 1 : 1 - Math.exp(-VELO.rapido * dt);
      material.opacity = mezcla(material.opacity, tras ? VELO.opaco : 0, k);
      malla.visible = material.opacity > NADA;
      if (tras) lejos = tras.distanceTo(cam.position) + VELO.detras * escala;
      malla.quaternion.copy(cam.quaternion);
      malla.position.set(0, 0, -lejos).applyMatrix4(cam.matrixWorld);
    },
  };
}
