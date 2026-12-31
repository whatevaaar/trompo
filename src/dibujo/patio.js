// El lugar armado: piso, barda, bordo y cosas alrededor. En la portada se ve la
// barda; en la mesa, el círculo. El patio trae además piedras y cerillos.
import * as THREE from "three";
import { azar, rango } from "../base/rng.js";
import { alturaPiso } from "../fisica/mundo.js";
import { TINTAS } from "../piezas/tintas.js";
import { barda, etiqueta } from "./barda.js";
import { bordo } from "./bordo.js";
import { bultos } from "./bulto.js";
import { polar, textura, VUELTA } from "./lienzo.js";
import { lienzoTelon, telon } from "./telon.js";
import { terreno } from "./terreno.js";
import { delinea, entinta, GRUESO, UMBRAL } from "./tinta.js";
/** @import { Acabado } from "./escenarios.js" */
/** @import { Pausado } from "./terreno.js" */

/** Dónde va cada cosa, desde el grupo. Cajas: posición (cm), giro y escala. Cerillos: x, z y
 * hacia dónde apuntan.
 * @typedef {{ cajas: { en: number[], gira: number[], escala: number }[], cerillos: number[][] }} Lugar */

const PIEDRAS = {
  cuantas: 130,
  q: [41, 72],
  tam: [0.25, 2.45],
  curva: 5,
  hunde: 0.25,
  tono: [0.06, 0.09],
  satura: 0.35,
  luz: [0.3, 0.52],
  // Bultos de la piedra: cuánto, y a qué ritmo en cada eje.
  bulto: [0.82, 0.3],
  ritmo: [7, 5, 3],
  chata: 0.7,
};
const CERILLO = {
  largo: 40,
  ancho: 2.3,
  escala: 0.18,
  madera: "#e6bd80",
  // Silueta de la cabeza: radio y altura desde el centro del palo.
  cabeza: [
    [1.5, 16.9],
    [2, 18.4],
    [2.5, 20.8],
    [2.4, 21.9],
    [1.4, 23.8],
    [0, 24.4],
  ],
  lados: 20,
};
// La semilla de lo que se pinta en el fondo.
const TELAR = 11;
const CAJA = { cm: [3.8, 5.2, 1.5], lija: "#4a2a22", carton: "#dcb98a" };
/** @type {Lugar} */
const EN_PORTADA = {
  cajas: [{ en: [-4.7, 2.8, -6.5], gira: [-0.03, 0.3, 0], escala: 1.05 }],
  cerillos: [
    [6.6, -2.5, 1.1],
    [5.2, 2.6, 0.5],
    [-5.4, 2.4, -0.9],
  ],
};
/** @type {Lugar} */
const EN_MESA = {
  cajas: [
    { en: [-13, 4, -44], gira: [-0.12, 0.35, 0], escala: 1.6 },
    { en: [19, 1.3, -45], gira: [-Math.PI / 2, 0, 0.5], escala: 1.6 },
  ],
  cerillos: [
    [2, -43, 0.7],
    [7, -47, 1.9],
    [-4, -49, 1.2],
    [44, 8, 0.4],
    [-43, 12, 2],
    [10, 45, 1.2],
  ],
};

/** @type {(color: string, map?: THREE.Texture) => THREE.MeshLambertMaterial} */
const mate = (color, map) =>
  entinta(
    new THREE.MeshLambertMaterial({ color, ...(map && { map }) }),
    UMBRAL.mate,
  );
/** Mete una malla con sombra y contorno.
 * @type {(grupo: THREE.Group, m: THREE.Mesh, grueso: number, forma?: "lisa" | "caja" | "piedra") => void} */
function mete(grupo, m, grueso, forma) {
  m.castShadow = m.receiveShadow = true;
  grupo.add(m);
  delinea(m, grueso, forma);
}
/** Una piedra con bultos. @type {() => THREE.BufferGeometry} */
function piedra() {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const { ritmo, bulto, chata } = PIEDRAS;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const onda = Math.sin(x * ritmo[0] + y * ritmo[1] + z * ritmo[2]);
    const k = bulto[0] + bulto[1] * Math.abs(onda);
    p.setXYZ(i, x * k, y * k * chata, z * k);
  }
  g.computeVertexNormals();
  return g;
}
/** Fuera del círculo: nadie se tropieza. @type {(grupo: THREE.Group) => void} */
function piedras(grupo) {
  const r = azar(PIEDRAS.cuantas);
  const { q, tam, curva, hunde, tono, satura, luz, cuantas } = PIEDRAS;
  const malla = new THREE.InstancedMesh(piedra(), mate("white"), cuantas);
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < cuantas; i++) {
    const [x, z] = polar(rango(r, q), r() * VUELTA);
    const s = tam[0] + (tam[1] - tam[0]) * r() ** curva;
    o.position.set(x, alturaPiso(x, z) + s * hunde, z);
    o.rotation.set(r(), r() * VUELTA, r());
    o.scale.setScalar(s);
    o.updateMatrix();
    malla.setMatrixAt(i, o.matrix);
    malla.setColorAt(i, c.setHSL(rango(r, tono), satura, rango(r, luz)));
  }
  mete(grupo, malla, GRUESO.piedra, "piedra");
}
/** @type {(grupo: THREE.Object3D, cerillos: number[][]) => void} */
function palitos(grupo, cerillos) {
  const { largo, ancho, cabeza, lados, escala } = CERILLO;
  const palo = new THREE.BoxGeometry(ancho, largo, ancho);
  const bola = new THREE.LatheGeometry(
    cabeza.map(([x, y]) => new THREE.Vector2(x, y)),
    lados,
  );
  const madera = mate(CERILLO.madera);
  const rojo = mate(TINTAS.rojo);
  for (const [x, z, a] of cerillos) {
    const uno = new THREE.Group();
    mete(uno, new THREE.Mesh(palo, madera), GRUESO.cosa, "caja");
    mete(uno, new THREE.Mesh(bola, rojo), GRUESO.cosa);
    uno.position.set(x, alturaPiso(x, z) + ancho * escala, z);
    uno.rotation.set(Math.PI / 2, 0, a);
    uno.scale.setScalar(escala);
    grupo.add(uno);
  }
}
/** @type {THREE.Material | undefined} */
let cara;
/** Cerillos y cajitas, a la altura del piso si el grupo está en el origen.
 * @type {(grupo: THREE.Object3D, lugar: Lugar) => void} */
export function utileria(grupo, lugar) {
  cara ??= mate("white", textura(etiqueta()));
  palitos(grupo, lugar.cerillos);
  const [lija, carton] = [mate(CAJA.lija), mate(CAJA.carton)];
  const lados = [lija, lija, carton, carton, cara, cara];
  const [w, h, fondo] = CAJA.cm;
  const cuerpo = new THREE.BoxGeometry(w, h, fondo);
  for (const { en, gira, escala } of lugar.cajas) {
    const caja = new THREE.Group();
    mete(caja, new THREE.Mesh(cuerpo, lados), GRUESO.cosa, "caja");
    caja.position.set(en[0], en[1] + alturaPiso(en[0], en[2]), en[2]);
    caja.rotation.set(gira[0], gira[1], gira[2]);
    caja.scale.setScalar(escala);
    grupo.add(caja);
  }
}
/** @typedef {{ suelo: THREE.Mesh[], portada: THREE.Group, mesa: THREE.Group }} Armado */
/** Lo que se ve desde la portada, a pasos. La mesa queda vacía.
 * @type {(a: Acabado) => Pausado<Armado>} */
export function* lugar(a) {
  const portada = new THREE.Group();
  const suelo = yield* terreno(a.suelo);
  yield;
  portada.add(yield* barda(a.barda));
  yield;
  if (a.portada) portada.add(...(yield* bultos(a.portada)));
  else utileria(portada, EN_PORTADA);
  return { suelo, portada, mesa: new THREE.Group() };
}
/** Pone la mesa: bordo, cosas y fondo.
 * @type {(a: Acabado, mesa: THREE.Group) => Pausado<void>} */
export function* ponMesa(a, mesa) {
  bordo(mesa, a.borde);
  yield;
  if (a.mesa) mesa.add(...(yield* bultos(a.mesa)));
  else {
    piedras(mesa);
    utileria(mesa, EN_MESA);
  }
  yield;
  if (!a.telon) return;
  const g = lienzoTelon();
  yield* a.telon(g, azar(TELAR));
  mesa.add(telon(g));
}
