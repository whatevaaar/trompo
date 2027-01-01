// El cerillo grande: un palo que se arquea con lo que se atora y una cabeza que
// se calienta. Va de la mano, abajo, a la lija, arriba.
import * as THREE from "three";
import { lista } from "../../base/num.js";
import { oro, rojo, tinta } from "../../piezas/tintas.js";
import { TONO } from "../bulto.js";
import { cosa } from "./cosas.js";

/** De la mano a la cabeza (cm). */
export const LARGO = 4.5;
const PALO = { r: 0.3, tramos: 12, nada: 0.001 };
const CABEZA = [
  [0, -0.75],
  [0.36, -0.66],
  [0.5, -0.3],
  [0.58, 0.15],
  [0.5, 0.6],
  [0.26, 0.9],
  [0, 0.98],
];
// Lo que se separa de la lija: la mano y la cabeza.
const Z = { mano: 1.5, cabeza: 0.5 };
const BRASA = { color: oro.base, k: 0.3 };

export function palillo() {
  const grupo = new THREE.Group();
  const { r, tramos } = PALO;
  const palo = cosa([
    {
      torno: [
        [0, 0],
        ...lista(tramos + 1, (i) => [r, (LARGO * i) / tramos]),
        [0, LARGO],
      ],
      color: TONO.palo,
    },
  ]);
  const cabeza = cosa([{ torno: CABEZA, color: rojo.base }]);
  cabeza.position.y = LARGO;
  grupo.add(palo, cabeza);
  /** El palo derecho, para arquearlo desde ahí. */
  const derechos = palo.children.flatMap((m) => {
    if (!(m instanceof THREE.Mesh)) return [];
    m.frustumCulled = false;
    const p = m.geometry.attributes.position;
    return [{ p, de: p.array.slice() }];
  });
  let arco = 0;
  /** @type {(a: number) => void} */
  function arquea(a) {
    if (Math.abs(a - arco) < PALO.nada) return;
    arco = a;
    for (const { p, de } of derechos) {
      for (let i = 0; i < p.count; i++) {
        const j = i * p.itemSize;
        const s = de[j + 1] / LARGO;
        // Fijo en las dos puntas; a la mitad, todo.
        p.setX(i, de[j] + a * (1 - (2 * s - 1) ** 2));
      }
      p.needsUpdate = true;
    }
  }
  const brasa = new THREE.Color(BRASA.color);
  const carbon = new THREE.Color(tinta.base);
  /** @type {THREE.MeshLambertMaterial[]} */
  const pieles = [];
  cabeza.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material.emissive) pieles.push(o.material);
  });
  return {
    grupo,
    /** Va de la mano (x, y) a donde va la cabeza; `alza`, lo despegado de la lija y
     * `a`, lo que se arquea (cm).
     * @type {(x: number, y: number, cabeza: number, alza: number, a: number) => void} */
    pon(x, y, cabezaX, alza, a) {
      const dx = cabezaX - x;
      grupo.position.set(x, y, Z.mano + alza);
      grupo.rotation.set(
        -Math.asin((Z.mano - Z.cabeza) / LARGO),
        0,
        -Math.asin(dx / LARGO),
      );
      arquea(a);
    },
    /** @type {(calor: number) => void} */
    calienta(calor) {
      for (const m of pieles)
        m.emissive.copy(brasa).multiplyScalar(calor * calor * BRASA.k);
    },
    /** Ya ardió. @type {(si: boolean) => void} */
    quema(si) {
      for (const m of pieles) {
        m.color.copy(carbon);
        if (!si) m.color.setScalar(1);
      }
    },
  };
}
/** A qué altura queda la cabeza (cm), si la mano está en `y` y se ladea `dx`.
 * @type {(y: number, dx: number) => number} */
export const cabezaEn = (y, dx) =>
  y + Math.sqrt(Math.max(0, LARGO ** 2 - dx ** 2 - (Z.mano - Z.cabeza) ** 2));
