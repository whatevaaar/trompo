// El busto de un vecino: un pivote por parte que cambia de pose, y la cara de
// tinta por delante (ADR 0027). Las medidas van en el espacio del busto, con el
// eje Z hacia quien mira.
import * as THREE from "three";
import { PIEL } from "../../piezas/tintas.js";
import { segmento } from "../bulto.js";
import { cuadroDe, HOJA } from "./cara.js";
import { brazo, firme, impulso } from "./gestos.js";
import { entradas, peso } from "./entrada.js";
import { tender } from "./piola.js";
/** @import { Pieza, Tintas } from "../bulto.js" */
/** @import { Ademan } from "./gestos.js" */
/** @import { Cual, Rasgos } from "./muecas.js" */

/**
 * @typedef {object} Ficha
 * @property {string} nombre
 * @property {string} mana  cómo juega: su clave en `src/partida/manas.js`
 * @property {keyof typeof entradas} entrada
 * @property {[import("./manos.js").Agarre,import("./manos.js").Agarre]} agarres
 * @property {Rasgos} rasgos    su cara y su piel
 * @property {string} camisa
 * @property {[string, string]} fondo  los rayos de su estampa: claro y oscuro
 * @property {number[]} escala
 * @property {number[]} cabeza
 * @property {number[]} actitud  hacia dónde tiene la cabeza (rad)
 * @property {Pieza[]} pelo
 * @property {Pieza[]} ropa
 * @property {Pieza[]} frente    lo que tiene delante, que no se mueve con él
 * @property {Ademan} [gesto]
 * @property {Pieza[]} [izquierda]  lo que trae en cada mano
 * @property {Pieza[]} [derecha]
 * @property {boolean} [piola]   con una cuerda de mano a mano
 *
 * @typedef {Tintas & { cara: THREE.MeshBasicMaterial, hilo: THREE.Material }} Materiales
 *   los de todos los vecinos: aquí no se sueltan
 *
 * @typedef {object} Actor
 * @property {THREE.Group} raiz
 * @property {(t: number, cual: Cual, dt?: number, presenta?:boolean) => void} anima  `t`, su reloj
 *   (s); sin `dt`, de golpe
 * @property {() => void} suelta
 */
const LADOS = [-1, 1];
const CABEZA = {
  alto: 1.02,
  centro: [0, 0.54, 0],
  caja: [2.08, 2.04, 1.7],
  radio: 0.43,
  nariz: { en: [0, 0.42, 0.86], bola: [0.2, 0.15, 0.2] },
  oreja: { x: 1.068, y: 0.45, bola: [0.276, 0.357, 0.213] },
  hueco: { x: 1.12, z: 0.18, bola: [0.13, 0.184, 0.05] },
  // La cara de tinta: qué tan grande y qué tan adelante.
  cara: { lado: 2.2, z: 0.865 },
};
const TORSO = {
  cuello: { en: [0, 0.48, 0], caja: [1.1, 1, 1] },
  pecho: { en: [0, -1.28, 0], caja: [3, 3.6, 1.48] },
  hombro: { x: 1.39, y: -0.11, z: 0.41, caja: [1.04, 1.16, 1.2], radio: 0.37 },
  cae: 0.34,
};
/** Hacia dónde se va la cabeza con cada mueca, desde su actitud (rad), y con
 * cuánta fuerza la acompañan los brazos. @type {Record<Cual, { va: number[], brazos: number }>} */
const POSES = {
  reposo: { va: [0, 0, 0], brazos: 0 },
  parpadea: { va: [0, 0, 0], brazos: 0 },
  reojo: { va: [0.02, 0.1, 0.03], brazos: 0 },
  trama: { va: [0.13, 0.06, 0.09], brazos: 0.3 },
  golpe: { va: [-0.26, 0.12, -0.16], brazos: -0.5 },
  apuro: { va: [0.06, -0.05, 0.05], brazos: -0.3 },
  gana: { va: [-0.16, 0.1, -0.08], brazos: 1 },
  pierde: { va: [0.17, -0.1, 0.1], brazos: -0.35 },
};
const RITMO = {
  respira: 0.023,
  asiente: 0.04,
  // Lo que tarda la cabeza en llegar (1/s), y cómo tiembla en un apuro.
  llega: 11,
  tiembla: { cuanto: 0.035, ritmo: 31 },
};

/** @type {(f: Ficha, m: Materiales) => THREE.Group} */
function cabeza(f, m) {
  const { base, sombra } = PIEL[f.rasgos.piel];
  const { alto, centro, caja, radio, nariz, oreja, hueco, cara } = CABEZA;
  const piezas = [
    { color: base, en: centro, caja, radio },
    { color: base, ...nariz },
    ...f.pelo,
  ];
  for (const s of LADOS)
    piezas.push(
      { color: base, en: [s * oreja.x, oreja.y, 0], bola: oreja.bola },
      {
        color: sombra,
        en: [s * hueco.x, oreja.y, hueco.z],
        bola: hueco.bola,
        sinFilo: true,
      },
    );
  const grupo = segmento(piezas, m);
  grupo.position.y = alto;
  grupo.scale.fromArray(f.cabeza);
  const tinta = new THREE.Mesh(
    new THREE.PlaneGeometry(cara.lado, cara.lado),
    m.cara,
  );
  tinta.position.set(0, centro[1], cara.z);
  grupo.add(tinta);
  return grupo;
}
/** @type {(f: Ficha, m: Materiales) => THREE.Group} */
function torso(f, m) {
  const { cuello, pecho, hombro, cae } = TORSO;
  const { x, y, z, ...manga } = hombro;
  const { radio } = CABEZA;
  const grupo = segmento(
    [
      { color: f.camisa, ...pecho, radio },
      { color: PIEL[f.rasgos.piel].sombra, ...cuello, radio },
      ...f.ropa,
      ...LADOS.map((s) => ({
        color: f.camisa,
        en: [s * x, y, z],
        gira: [0, 0, s * cae],
        ...manga,
      })),
    ],
    m,
  );
  grupo.scale.fromArray(f.escala);
  return grupo;
}
/** @type {(f: Ficha, m: Materiales) => Actor} */
export function busto(f, m) {
  const cuerpo = torso(f, m);
  const cara = cabeza(f, m);
  const ademan = f.gesto ?? firme;
  const { base } = PIEL[f.rasgos.piel];
  const brazos = [f.izquierda, f.derecha].map((trae, i) =>
    brazo(base, i, ademan, m, trae, f.agarres[i]),
  );
  cuerpo.add(cara, ...brazos.map((b) => b.grupo));
  const piola = f.piola
    ? tender(cuerpo, brazos[0].mano, brazos[1].mano, m.hilo)
    : null;
  const raiz = new THREE.Group().add(cuerpo);
  if (f.frente.length) raiz.add(segmento(f.frente, m));

  /** @type {Cual} */
  let antes = "reposo";
  let desde = 0;
  const va = new THREE.Vector3();
  const quiere = new THREE.Vector3().fromArray(f.actitud);
  va.copy(quiere);
  /** @type {Actor["anima"]} */
  function anima(t, cual, dt = Infinity, presenta = false) {
    const pose = POSES[cual];
    const saludo =
      presenta && cual === "reposo" ? entradas[f.entrada] : undefined;
    // Ver de reojo o parpadear no es otra pose: los brazos ni se enteran.
    if (POSES[antes].brazos !== pose.brazos) desde = t;
    antes = cual;
    const golpe = impulso(t - desde, 0) * pose.brazos;
    quiere.fromArray(f.actitud).add({
      x: pose.va[0] * (cual === "gana" ? ademan.orgullo / firme.orgullo : 1),
      y: pose.va[1],
      z: pose.va[2],
    });
    if (saludo)
      for (const a of saludo) {
        const k = peso(t, a);
        quiere.x += k * a.cara[0];
        quiere.y += k * a.cara[1];
        quiere.z += k * a.cara[2];
      }
    va.lerp(quiere, 1 - Math.exp(-RITMO.llega * dt));
    const { cuanto, ritmo } = RITMO.tiembla;
    const nervio = cual === "apuro" ? cuanto * Math.sin(t * ritmo) : 0;
    cara.rotation.set(
      va.x + RITMO.asiente * (Math.sin(t) + golpe),
      va.y,
      va.z + nervio,
    );
    cuerpo.position.y = RITMO.respira * Math.sin(t * 2);
    m.cara.map?.offset.fromArray(cuadroDe(cual));
    for (const b of brazos) b.mueve(t, t - desde, pose.brazos, saludo);
    piola?.();
  }
  anima(0, "reposo");
  return {
    raiz,
    anima,
    suelta() {
      raiz.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    },
  };
}
/** Lo que se ve de la hoja de la cara: un cuadro. */
export const CUADRO = 1 / HOJA.lado;
