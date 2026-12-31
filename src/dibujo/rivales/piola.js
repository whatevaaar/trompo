// Cada tramo sigue un arco entre los puntos de agarre. Una sola malla
// instanciada por cuerda, sin intervenir en la física del lanzamiento.
import {
  CylinderGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from "three";
import { TINTAS } from "../../piezas/tintas.js";
/** @import {Group} from "three" */
const hilo = {
  tramos: 16,
  radio: 0.034,
  caida: 0.57,
  mitad: 0.5,
  solape: 0.012,
  agarre: [0, 0, 0.65],
  lados: 6,
};
/** @type {(torso:Group,a:Group,b:Group)=>()=>void} */
export function tender(torso, a, b) {
  const { radio, tramos, caida, solape, agarre, lados } = hilo;
  const cuerda = new InstancedMesh(
    new CylinderGeometry(radio, radio, 1, lados),
    new MeshBasicMaterial({ color: TINTAS.papel }),
    tramos,
  );
  cuerda.frustumCulled = false;
  torso.add(cuerda);
  const pieza = new Object3D(),
    eje = new Vector3(0, 1, 0);
  const izquierda = new Vector3(),
    derecha = new Vector3(),
    previo = new Vector3(),
    punto = new Vector3(),
    delta = new Vector3();
  return () => {
    torso.worldToLocal(a.localToWorld(izquierda.fromArray(agarre)));
    torso.worldToLocal(b.localToWorld(derecha.fromArray(agarre)));
    previo.copy(izquierda);
    for (let i = 0; i < tramos; i++) {
      const p = (i + 1) / tramos;
      punto.lerpVectors(izquierda, derecha, p);
      punto.y -= caida * Math.sin(Math.PI * p);
      delta.subVectors(punto, previo);
      pieza.position.lerpVectors(previo, punto, hilo.mitad);
      pieza.scale.y = delta.length() + solape;
      pieza.quaternion.setFromUnitVectors(eje, delta.normalize());
      pieza.updateMatrix();
      cuerda.setMatrixAt(i, pieza.matrix);
      previo.copy(punto);
    }
    cuerda.instanceMatrix.needsUpdate = true;
  };
}
