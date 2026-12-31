// Cada tramo sigue un arco entre los puntos de agarre. Una sola malla
// instanciada por cuerda, sin intervenir en la física del lanzamiento.
import * as THREE from "three";
const HILO = {
  tramos: 16,
  radio: 0.034,
  caida: 0.57,
  mitad: 0.5,
  solape: 0.012,
  agarre: [0, 0, 0.65],
  lados: 6,
};
/** De la mano `a` a la `b`. → la vuelve a tender, cuando se movieron.
 * @type {(torso: THREE.Group, a: THREE.Group, b: THREE.Group, hilo: THREE.Material) => () => void} */
export function tender(torso, a, b, hilo) {
  const { radio, tramos, caida, solape, agarre, lados } = HILO;
  const cuerda = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(radio, radio, 1, lados),
    hilo,
    tramos,
  );
  cuerda.frustumCulled = false;
  torso.add(cuerda);
  const pieza = new THREE.Object3D(),
    eje = new THREE.Vector3(0, 1, 0);
  const izquierda = new THREE.Vector3(),
    derecha = new THREE.Vector3(),
    previo = new THREE.Vector3(),
    punto = new THREE.Vector3(),
    delta = new THREE.Vector3();
  return () => {
    torso.worldToLocal(a.localToWorld(izquierda.fromArray(agarre)));
    torso.worldToLocal(b.localToWorld(derecha.fromArray(agarre)));
    previo.copy(izquierda);
    for (let i = 0; i < tramos; i++) {
      const p = (i + 1) / tramos;
      punto.lerpVectors(izquierda, derecha, p);
      punto.y -= caida * Math.sin(Math.PI * p);
      delta.subVectors(punto, previo);
      pieza.position.lerpVectors(previo, punto, HILO.mitad);
      pieza.scale.y = delta.length() + solape;
      pieza.quaternion.setFromUnitVectors(eje, delta.normalize());
      pieza.updateMatrix();
      cuerda.setMatrixAt(i, pieza.matrix);
      previo.copy(punto);
    }
    cuerda.instanceMatrix.needsUpdate = true;
  };
}
