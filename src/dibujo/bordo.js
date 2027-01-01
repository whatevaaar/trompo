// El bordo: una guarnición de banqueta alrededor de la tierra. Su cara de
// adentro está justo donde la física detiene al trompo (`BORDO.radio`).
import * as THREE from "three";
import { azar, rango } from "../base/rng.js";
import { alturaPiso, BORDO } from "../fisica/mundo.js";
import { polar, VUELTA } from "./lienzo.js";
import { delinea, entinta, GRUESO, UMBRAL } from "./tinta.js";

const PIEDRA = {
  cuantas: 40,
  // Grueso y alto (cm), cuánto se entierra y qué tanto llena su lugar.
  fondo: 1.7,
  alto: 2.5,
  hunde: 0.4,
  llena: 0.93,
  // Puestas a mano: ninguna queda igual de alta ni de derecha.
  altura: [0.9, 1.08],
  chueca: [-0.025, 0.025],
};

/** Lo más que sube sobre el piso, con su contorno (cm). */
export const SUBE = PIEDRA.alto * PIEDRA.altura[1] + PIEDRA.hunde;

/** @type {(grupo: THREE.Group, colores: string[]) => void} */
export function bordo(grupo, colores) {
  const { cuantas, fondo, alto, hunde, llena } = PIEDRA;
  const r = azar(cuantas);
  const ancho = ((BORDO.radio * VUELTA) / cuantas) * llena;
  const m = new THREE.InstancedMesh(
    new THREE.BoxGeometry(fondo, alto + hunde, ancho),
    entinta(new THREE.MeshLambertMaterial(), UMBRAL.mate),
    cuantas,
  );
  const o = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < cuantas; i++) {
    const a = (i * VUELTA) / cuantas;
    const [x, z] = polar(BORDO.radio + fondo / 2, a);
    const k = rango(r, PIEDRA.altura);
    o.position.set(x, alturaPiso(x, z) + (alto * k - hunde) / 2, z);
    o.rotation.y = -a + rango(r, PIEDRA.chueca);
    o.scale.y = k;
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, color.set(colores[i % colores.length]));
  }
  m.castShadow = m.receiveShadow = true;
  grupo.add(m);
  delinea(m, GRUESO.cosa, "caja");
}
