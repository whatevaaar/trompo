// Las cinco de la tarde: sol bajo y naranja, sombra azul y un árbol que solo se
// ve por la sombra de sus hojas.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { azar, rango } from "../base/rng.js";
import { LEJOS, LUZ } from "../piezas/tintas.js";

const SOL = {
  // Sobre la caja va más alto: si no, sus paredes tapan todo el paño.
  alto: { portada: 34, mesa: 34, caja: 66 },
  color: LUZ.sol,
  fuerza: 4.3,
  de: [-50, 34, 36],
  sombra: 2048,
  suave: 5,
  sesgo: [-0.0005, 0.05],
  lejos: 260,
  // Medio lado (cm) de lo que alcanza a tener sombra.
  alcance: { portada: 22, mesa: 46, caja: 29 },
};
const CIELO = { arriba: LUZ.cielo, abajo: LUZ.suelo, fuerza: 0.8 };
const REFLEJO = { fuerza: 0.2, borroso: 0.03 };
const EXPONE = 1.05;
// El centro del patio.
const PATIO = { x: 0, z: 0 };
const HOJAS = {
  cuantas: 44,
  caja: [24, 18, 30],
  tam: [0.7, 1.5],
  giro: 6,
  punta: 3.4,
  panza: 1.3,
  en: { portada: [-22, 15, 22], mesa: [-36, 27, 16], caja: [-26, 21, 4] },
  // Viento: cuánto (rad) y qué tan rápido, en dos ejes.
  mece: [
    [0.05, 0.7],
    [0.06, 1.1],
  ],
};

/** No se ven: solo proyectan sombra. @type {() => THREE.InstancedMesh} */
function hojas() {
  const { punta, panza, caja, giro, cuantas, tam } = HOJAS;
  const hoja = new THREE.Shape();
  hoja.moveTo(0, 0);
  hoja.quadraticCurveTo(panza, panza, 0, punta);
  hoja.quadraticCurveTo(-panza, panza, 0, 0);
  const nada = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide,
    colorWrite: false,
    depthWrite: false,
  });
  const forma = new THREE.ShapeGeometry(hoja);
  const m = new THREE.InstancedMesh(forma, nada, cuantas);
  const r = azar(cuantas);
  const o = new THREE.Object3D();
  for (let i = 0; i < cuantas; i++) {
    const [x, y, z] = caja.map((lado) => (r() - 1 / 2) * lado);
    o.position.set(x, y, z);
    o.rotation.set(r() * giro, r() * giro, r() * giro);
    o.scale.setScalar(rango(r, tam));
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.castShadow = true;
  m.frustumCulled = false;
  return m;
}
/** @type {() => THREE.DirectionalLight} */
function sol() {
  const l = new THREE.DirectionalLight(SOL.color, SOL.fuerza);
  l.position.set(SOL.de[0], SOL.de[1], SOL.de[2]);
  l.castShadow = true;
  l.shadow.mapSize.set(SOL.sombra, SOL.sombra);
  [l.shadow.bias, l.shadow.normalBias] = SOL.sesgo;
  l.shadow.radius = SOL.suave;
  l.shadow.camera.far = SOL.lejos;
  return l;
}
/**
 * @typedef {object} Tarde
 * @property {(cual: "portada" | "mesa" | "caja", en?: { x: number, z: number }, alcance?: number) => void} modo
 *   qué alumbra, alrededor de dónde y hasta dónde llegan las sombras (cm)
 * @property {(seg: number) => void} mece
 * @property {(lado: number) => void} sombra  lado del mapa (px); 0, sin sombra
 */
/** @type {(render: THREE.WebGLRenderer, escena: THREE.Scene) => Tarde} */
export function tarde(render, escena) {
  render.toneMapping = THREE.NeutralToneMapping;
  render.toneMappingExposure = EXPONE;
  render.shadowMap.enabled = true;
  render.shadowMap.type = THREE.PCFSoftShadowMap;
  const refleja = new THREE.PMREMGenerator(render);
  const cuarto = refleja.fromScene(new RoomEnvironment(), REFLEJO.borroso);
  refleja.dispose();
  escena.environment = cuarto.texture;
  escena.environmentIntensity = REFLEJO.fuerza;
  escena.background = new THREE.Color(LEJOS);
  const luz = sol();
  const arbol = hojas();
  const { arriba, abajo, fuerza } = CIELO;
  escena.add(
    luz,
    luz.target,
    arbol,
    new THREE.HemisphereLight(arriba, abajo, fuerza),
  );
  return {
    modo(cual, en = PATIO, a = SOL.alcance[cual]) {
      const c = luz.shadow.camera;
      [c.left, c.right, c.top, c.bottom] = [-a, a, a, -a];
      c.updateProjectionMatrix();
      const [x, y, z] = HOJAS.en[cual];
      arbol.position.set(x + en.x, y, z + en.z);
      luz.position.set(SOL.de[0] + en.x, SOL.alto[cual], SOL.de[2] + en.z);
      luz.target.position.set(en.x, 0, en.z);
    },
    sombra(lado) {
      luz.castShadow = lado > 0;
      if (!lado) return;
      luz.shadow.mapSize.set(lado, lado);
      luz.shadow.map?.dispose();
      luz.shadow.map = null;
    },
    mece(seg) {
      const [[a, va], [b, vb]] = HOJAS.mece;
      arbol.rotation.set(Math.sin(seg * va) * a, 0, Math.sin(seg * vb) * b);
    },
  };
}
