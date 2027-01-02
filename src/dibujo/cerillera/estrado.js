// El fondo del taller y de la mesa de pintura (ADR 0042): azul parejo y un sol de papel
// donde resalta tu trompo. Crece desde atrás de él y siempre mira a la cámara.
import * as THREE from "three";
import { papel, TINTA, TINTAS } from "../../piezas/tintas.js";

/** Lo que mide el sol (cm), y a qué altura de donde se para tu trompo va su centro. */
export const SOL = { radio: 6.9, alto: 5.3 };
const LADOS = 96;
// El azul, hasta tapar cualquier pantalla; la orilla del sol, y qué tan atrás va todo.
const AZUL = 90;
const FILO = 0.2;
const ATRAS = 7;
// Cada capa, tantito adelante de la otra (cm).
const CAPA = 0.05;

export function estrado() {
  const grupo = new THREE.Group();
  /** @type {(radio: number, color: string, i: number) => THREE.Mesh} */
  const disco = (radio, color, i) => {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(radio, LADOS),
      new THREE.MeshBasicMaterial({ color, toneMapped: false }),
    );
    m.position.z = i * CAPA;
    grupo.add(m);
    return m;
  };
  const azul = disco(1, TINTAS.azul, 0);
  const sol = [
    disco(SOL.radio + FILO, TINTA, 1),
    disco(SOL.radio, papel.luz, 2),
  ];
  const hacia = new THREE.Vector3();
  return {
    grupo,
    /** Detrás de ese punto, visto desde ahí. `k`: de 0, no está, a 1.
     * @type {(centro: THREE.Vector3, ojo: THREE.Vector3, k: number) => void} */
    pon(centro, ojo, k) {
      grupo.visible = k > 0;
      if (!k) return;
      hacia.copy(ojo).sub(centro).normalize();
      grupo.position.copy(centro).addScaledVector(hacia, -ATRAS);
      grupo.lookAt(ojo);
      azul.scale.setScalar(Math.max(k * k * AZUL, CAPA));
      for (const s of sol) s.scale.setScalar(Math.max(k, CAPA));
    },
  };
}
