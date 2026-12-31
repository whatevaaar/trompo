// La utilería de cada lugar, armada con piezas sencillas que se describen como
// datos. Todo lo de un grupo sale en una sola malla con su contorno: por más
// cosas que haya, son dos dibujos por cuadro.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { lista } from "../base/num.js";
import { alturaPiso } from "../fisica/mundo.js";
import {
  BARRO,
  MADERA,
  TINTA,
  TINTAS,
  cuarto,
  medio,
  azul,
  nopal,
  papel,
} from "../piezas/tintas.js";
import { polar, VUELTA } from "./lienzo.js";
import { contorno, entinta, GRUESO, UMBRAL } from "./tinta.js";
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Pausado } from "./terreno.js" */

/** Una pieza, en cm. Lleva una sola figura:
 * `caja` ancho, alto y hondo; `palo` radio de arriba, de abajo y largo (y
 * lados); `torno` perfil (radio, altura); `bola` sus tres radios; `roca`, lo mismo
 * pero con bultos; `dona` radio,
 * grueso y arco (rad); `recorte` silueta con `grueso`; `rizo` radio de adentro,
 * de afuera, vueltas y ancho; `costuras`, las de un balón de ese radio.
 * @typedef {object} Pieza
 * @property {string} color
 * @property {number[]} [en]
 * @property {number[]} [gira]
 * @property {boolean} [sinFilo]  sin contorno: lo delgado se haría pura tinta
 * @property {number[]} [caja]
 * @property {number} [radio]  de las esquinas de la caja
 * @property {number[]} [palo]
 * @property {number[][]} [torno]
 * @property {number[]} [bola]
 * @property {number[]} [roca]
 * @property {number[]} [dona]
 * @property {number[][]} [recorte]
 * @property {number} [grueso]
 * @property {number[]} [rizo]
 * @property {number} [costuras]
 */
/** Una cosa puesta: `en`, x, z y, si no toca el piso, a qué altura queda. Si se
 * repite, `lugares`: x, z, cuánto gira y altura de cada copia.
 * @typedef {{ que: Pieza[], en?: number[], lugares?: number[][], gira?: number[], escala?: number }} Puesta */

const LADOS = { palo: 14, torno: 26, bola: 4, dona: [8, 20] };
// Los bultos de una piedra: cuánto, y a qué ritmo en cada eje.
const ROCA = { bulto: [0.82, 0.3], ritmo: [7, 5, 3] };
const RIZO = { pasos: 30, lamina: 0.16 };
// Los parches del balón, con radio 1: su tamaño, medio ancho de la costura y en
// cuántas partes se doblan para seguir la curva.
const PARCHE = {
  abre: 0.36,
  lados: 5,
  anillos: 3,
  tramos: 4,
  costura: 0.022,
  encima: 1.012,
};
// Lo que lleva cada punto: x, y, z, o rojo, verde y azul.
const EJES = 3;
const QUIETO = [0, 0, 0];

/** @type {(silueta: number[][], grueso: number) => THREE.BufferGeometry} */
function lamina(silueta, grueso) {
  const forma = new THREE.Shape(
    silueta.map(([x, y]) => new THREE.Vector2(x, y)),
  );
  return new THREE.ExtrudeGeometry(forma, {
    depth: grueso,
    bevelEnabled: false,
  }).translate(0, 0, -grueso / 2);
}
/** Una viruta: la lámina que suelta el cepillo, enroscada.
 * @type {(medidas: number[]) => THREE.BufferGeometry} */
function viruta([dentro, fuera, vueltas, ancho]) {
  const { pasos, lamina: grosor } = RIZO;
  const n = Math.ceil(pasos * vueltas);
  /** @type {(corre: number) => P[]} */
  const cara = (corre) =>
    lista(n + 1, (i) =>
      polar(
        dentro + ((fuera - dentro) * i) / n + corre,
        (i * vueltas * VUELTA) / n,
      ),
    );
  return lamina([...cara(grosor), ...cara(0).reverse()], ancho);
}
/** Una piedra con bultos. @type {(radios: number[]) => THREE.BufferGeometry} */
function roca([a, b, c]) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const { ritmo, bulto } = ROCA;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const onda = Math.sin(x * ritmo[0] + y * ritmo[1] + z * ritmo[2]);
    const k = bulto[0] + bulto[1] * Math.abs(onda);
    p.setXYZ(i, x * k * a, y * k * b, z * k * c);
  }
  g.computeVertexNormals();
  return g;
}
/** @type {(p: Pieza) => THREE.BufferGeometry} */
function figura(p) {
  if (p.caja && p.radio) {
    const [x, y, z] = p.caja;
    return new RoundedBoxGeometry(x, y, z, 2, p.radio);
  }
  if (p.caja) return new THREE.BoxGeometry(...p.caja);
  if (p.palo) {
    const [arriba, abajo, largo, lados = LADOS.palo] = p.palo;
    return new THREE.CylinderGeometry(arriba, abajo, largo, lados);
  }
  if (p.torno)
    return new THREE.LatheGeometry(
      p.torno.map(([r, y]) => new THREE.Vector2(r, y)),
      LADOS.torno,
    );
  if (p.dona) {
    const [radio, grueso, arco] = p.dona;
    return new THREE.TorusGeometry(radio, grueso, ...LADOS.dona, arco);
  }
  if (p.recorte) return lamina(p.recorte, p.grueso ?? 1);
  if (p.rizo) return viruta(p.rizo);
  if (p.roca) return roca(p.roca);
  if (p.costuras) return costuras(p.costuras);
  const [x, y, z] = p.bola ?? [1, 1, 1];
  return new THREE.IcosahedronGeometry(1, LADOS.bola).scale(x, y, z);
}
/** Lo cosido del balón, apenas por encima del cuero: doce parches de cinco
 * lados y la costura que va de uno a otro. Puntos de tres en tres.
 * @type {(radio: number) => THREE.BufferGeometry} */
function costuras(radio) {
  const { abre, lados, anillos, costura, encima, tramos } = PARCHE;
  const p = new THREE.IcosahedronGeometry(1, 0).attributes.position;
  /** @type {THREE.Vector3[]} */
  const puntas = [];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    if (!puntas.some((q) => q.distanceTo(v) < abre)) puntas.push(v);
  }
  /** @type {THREE.Vector3[]} */
  const pts = [];
  /** @type {(...v: THREE.Vector3[]) => void} */
  const cara = (...v) => {
    for (const q of v) pts.push(q.clone().setLength(radio * encima));
  };
  const lejos = Math.min(
    ...puntas.slice(1).map((v) => v.distanceTo(puntas[0])),
  );
  for (const v of puntas) {
    const vecinas = puntas.filter(
      (q) => q !== v && q.distanceTo(v) < lejos + abre,
    );
    const u = vecinas[0].clone().projectOnPlane(v).normalize();
    const w = v.clone().cross(u);
    // Una esquina del parche mira a cada vecina.
    /** @type {(k: number, i: number) => THREE.Vector3} */
    const esquina = (k, i) =>
      v
        .clone()
        .addScaledVector(u, abre * k * Math.cos((i * VUELTA) / lados))
        .addScaledVector(w, abre * k * Math.sin((i * VUELTA) / lados));
    for (let i = 0; i < lados; i++)
      for (let t = 0; t < tramos; t++) {
        /** @type {(k: number, s: number) => THREE.Vector3} */
        const en = (k, s) => esquina(k, i).lerp(esquina(k, i + 1), s / tramos);
        for (let k = 0; k < anillos; k++) {
          const [a, b] = [k / anillos, (k + 1) / anillos];
          cara(en(a, t), en(b, t), en(b, t + 1));
          cara(en(a, t), en(b, t + 1), en(a, t + 1));
        }
      }
    for (const q of vecinas) {
      const lado = v.clone().cross(q).setLength(costura);
      for (let t = 0; t < tramos; t++) {
        // Cada quien cose hasta la mitad.
        const [a, b] = [t, t + 1].map((k) =>
          v
            .clone()
            .lerp(q, abre / lejos + (k / tramos) * (1 / 2 - abre / lejos)),
        );
        const [c, d] = [a.clone().add(lado), b.clone().add(lado)];
        a.sub(lado);
        b.sub(lado);
        cara(a, c, d);
        cara(a, d, b);
      }
    }
  }
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const { position } = g.attributes;
  const v = new THREE.Vector3();
  const normales = pts.flatMap((_, i) =>
    v.fromBufferAttribute(position, i).normalize().toArray(),
  );
  return g.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(normales, EJES),
  );
}
/** @type {(p: Pieza, donde: THREE.Matrix4) => { cuerpo: THREE.BufferGeometry, filo: THREE.BufferGeometry | null }} */
function talla(p, donde) {
  const [x, y, z] = p.en ?? [0, 0, 0];
  const [a, b, c] = p.gira ?? [0, 0, 0];
  const aqui = donde
    .clone()
    .multiply(
      new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(a, b, c))
        .setPosition(x, y, z),
    );
  const g = figura(p);
  const cuerpo = g.index ? g.toNonIndexed() : g;
  cuerpo.deleteAttribute("uv");
  const n = cuerpo.attributes.position.count;
  const tono = new THREE.BufferAttribute(new Float32Array(n * EJES), EJES);
  const color = new THREE.Color(p.color);
  for (let i = 0; i < n; i++) tono.setXYZ(i, color.r, color.g, color.b);
  cuerpo.setAttribute("color", tono);
  cuerpo.applyMatrix4(aqui);
  if (p.sinFilo) return { cuerpo, filo: null };
  // Las esquinas se sueldan para que el contorno no se abra en las aristas.
  const suelto = new THREE.BufferGeometry();
  suelto.setAttribute("position", cuerpo.attributes.position.clone());
  const soldado = mergeVertices(suelto);
  soldado.computeVertexNormals();
  return { cuerpo, filo: soldado.toNonIndexed() };
}
/** Todas las cosas de un grupo, sobre el piso, con sombra y contorno.
 * @type {(cosas: Puesta[], rel?: Relieve) => Pausado<THREE.Mesh[]>} */
export function* bultos(cosas, rel) {
  /** @type {THREE.BufferGeometry[]} */
  const cuerpos = [];
  /** @type {THREE.BufferGeometry[]} */
  const filos = [];
  const o = new THREE.Object3D();
  const copias = cosas.flatMap(({ en = [0, 0], gira = QUIETO, ...c }) => {
    if (!c.lugares) return [{ ...c, en, gira }];
    return c.lugares.map(([x, z, giro = 0, alto = 0]) => ({
      ...c,
      en: [x, z, alto],
      gira: [0, giro, 0],
    }));
  });
  for (const { que, en, gira, escala = 1 } of copias) {
    const [x, z, alto = 0] = en;
    o.position.set(x, alturaPiso(x, z, rel) + alto, z);
    o.rotation.set(gira[0], gira[1], gira[2]);
    o.scale.setScalar(escala);
    o.updateMatrix();
    for (const p of que) {
      const { cuerpo, filo } = talla(p, o.matrix);
      cuerpos.push(cuerpo);
      if (filo) filos.push(filo);
    }
    yield;
  }
  const mate = new THREE.MeshLambertMaterial({ vertexColors: true });
  return junta(cuerpos, filos, {
    cuerpo: entinta(mate, UMBRAL.mate),
    filo: contorno(GRUESO.fina),
  });
}
/** @typedef {{ cuerpo: THREE.Material, filo: THREE.Material }} Tintas */
/** Estas piezas en una sola cosa que se mueve entera, con tintas que pone y
 * suelta quien la pide. @type {(piezas: Pieza[], tintas: Tintas) => THREE.Group} */
export function segmento(piezas, tintas) {
  const partes = piezas.map((p) => talla(p, new THREE.Matrix4()));
  const cuerpos = partes.map((p) => p.cuerpo);
  const filos = partes.flatMap(({ filo }) => filo ?? []);
  return new THREE.Group().add(...junta(cuerpos, filos, tintas));
}
/** @type {(cuerpos: THREE.BufferGeometry[], filos: THREE.BufferGeometry[], tintas: Tintas) => THREE.Mesh[]} */
function junta(cuerpos, filos, tintas) {
  const m = new THREE.Mesh(mergeGeometries(cuerpos), tintas.cuerpo);
  m.castShadow = m.receiveShadow = true;
  if (!filos.length) return [m];
  return [m, new THREE.Mesh(mergeGeometries(filos), tintas.filo)];
}
/** Los colores de la utilería: las cuatro tintas y las maderas del patio. */
export const TONO = {
  ...TINTAS,
  tinta: TINTA,
  palo: MADERA.clara,
  madera: MADERA.tostada,
  tabla: MADERA.parda,
  barro: BARRO.vivo,
  lamina: medio(azul.luz, papel.luz),
  hoja: cuarto(nopal.base, nopal.luz),
  hoja2: nopal.base,
  vidrio: medio(nopal.base, nopal.luz),
};
