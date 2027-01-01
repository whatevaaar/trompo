// La orilla de papel alrededor de tu trompo, como estampa recortada: con ella
// resalta contra cualquier cielo.
import * as THREE from "three";
import { papel } from "../../piezas/tintas.js";
import { contorno } from "../tinta.js";

// Cuánto más ancha que la tinta, y qué tan atrás de ella se dibuja.
const HALO = { ancho: 1.75, factor: 2, unidades: 400 };
const PAPEL = { value: new THREE.Color(papel.luz) };

/** Se la pone a todo lo que ya trae contorno. → con qué quitarla o ponerla.
 * @type {(cosa: THREE.Object3D) => (si: boolean) => void} */
export function halo(cosa) {
  /** @type {[THREE.Mesh, number][]} */
  const filos = [];
  cosa.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const grueso = o.material.uniforms?.grueso;
    if (grueso) filos.push([o, grueso.value]);
  });
  const orillas = filos.map(([filo, grueso]) => {
    const m = contorno(grueso * HALO.ancho);
    m.uniforms.tinta = PAPEL;
    m.polygonOffset = true;
    m.polygonOffsetFactor = HALO.factor;
    m.polygonOffsetUnits = HALO.unidades;
    // Va con su contorno, también si la pieza se daña o se barre (ADR 0030).
    const suyo = /** @type {THREE.Material} */ (filo.material);
    m.onBeforeCompile = suyo.onBeforeCompile;
    m.customProgramCacheKey = suyo.customProgramCacheKey;
    const orilla = new THREE.Mesh(filo.geometry, m);
    filo.add(orilla);
    return orilla;
  });
  return (si) => {
    for (const o of orillas) o.visible = si;
  };
}
