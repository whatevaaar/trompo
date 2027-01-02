// Dónde va cada cosa del menú y desde dónde se mira, según la pantalla: todo lo
// que se toca y el letrero tienen que caber.
import * as THREE from "three";
import { alturaPiso } from "../../fisica/mundo.js";
import { FOV } from "../mirador.js";
import { TITULAR } from "./cielo.js";
import { SOL } from "./estrado.js";
import { CARRETE, LADRILLO, TARIMA } from "./repisa.js";
/** @import { Mirada } from "../mirador.js" */

/** @typedef {[number, number, number]} Punto */
/**
 * @typedef {object} Acomodo
 * @property {boolean} acostado
 * @property {Punto} tesoros
 * @property {Punto} ladrillo
 * @property {number} tarima  lo que sube todo lo de atrás
 * @property {{ cerrada: Mirada, abierta: Mirada }} miradas  la de siempre y la del taller
 */

// Dos acomodos: parado y acostado. En cm; x a la derecha, z hacia quien mira.
const PARADO = { tesoros: [-7.1, -5.4], tarima: TARIMA };
const ACOSTADO = { tesoros: [-10, 0.5], tarima: 0 };
// Qué tan desde arriba se mira (rad): el menú y el taller.
const SUBE = { menu: 0.2, taller: 0.2 };
const HUNDE = 0.2;
// Lo que tiene que caber: el letrero y el trompo completo con su punta (cm).
const CABE = {
  solo: { x: 5.6, baja: -0.2 },
  // A los lados del letrero van las corcholatas.
  aire: 1.36,
  cerrada: [0.96, -0.94, 0.95],
  // En el taller, el sol completo.
  abierta: [0.97, -0.97, 0.97],
};

const BUSCA = { entre: [8, 320], vueltas: 26, centra: 4 };
/** La mirada más cercana, así de inclinada, en la que caben esos puntos.
 * `orilla`: hasta dónde llegan, de -1 a 1 [lados, abajo, arriba]. `pega`: a
 * dónde va lo que sobra de alto; -1, abajo y 1, arriba.
 * @type {(aspecto: number, sube: number, puntos: Punto[], orilla: number[], pega: number) => Mirada} */
export function encuadra(aspecto, sube, puntos, [lados, abajo, arriba], pega) {
  const cam = new THREE.PerspectiveCamera(FOV, aspecto);
  const hacia = new THREE.Vector3(0, Math.sin(sube), Math.cos(sube));
  const pts = puntos.map((p) => new THREE.Vector3(...p));
  const mira = new THREE.Vector3();
  for (const p of pts) mira.addScaledVector(p, 1 / pts.length);
  const [x, y, v] = [0, 0, 0].map(() => new THREE.Vector3());
  /** Dónde quedan sus orillas. @type {(d: number) => { x: number[], y: number[] }} */
  const mide = (d) => {
    cam.position.copy(mira).addScaledVector(hacia, d);
    cam.lookAt(mira);
    cam.updateMatrixWorld();
    const en = pts.map((p) => v.copy(p).project(cam).toArray());
    /** @type {(i: number) => number[]} */
    const de = (i) => {
      const cuales = en.map((p) => p[i]);
      return [Math.min(...cuales), Math.max(...cuales)];
    };
    return { x: de(0), y: de(1) };
  };
  const [ancho, alto] = [2 * lados, arriba - abajo];
  let [cerca, lejos] = BUSCA.entre;
  for (let n = 0; n < BUSCA.vueltas; n++) {
    const d = (cerca + lejos) / 2;
    const medio = d * Math.tan((FOV * Math.PI) / 360);
    for (let i = 0; i < BUSCA.centra; i++) {
      const m = mide(d);
      cam.matrixWorld.extractBasis(x, y, v);
      const sobra = Math.max(0, (alto - (m.y[1] - m.y[0])) / 2);
      const corre = (m.y[0] + m.y[1] - abajo - arriba) / 2 + pega * sobra;
      mira
        .addScaledVector(x, ((m.x[0] + m.x[1]) / 2) * medio * aspecto)
        .addScaledVector(y, corre * medio);
    }
    const m = mide(d);
    if (m.x[1] - m.x[0] < ancho && m.y[1] - m.y[0] < alto) lejos = d;
    else cerca = d;
  }
  mide(lejos);
  return { ojo: cam.position.clone(), mira };
}

/** `libre`: la proporción de lo que no tapa la página.
 * @type {(aspecto: number, libre: number) => Acomodo} */
export function acomoda(aspecto, libre) {
  const acostado = aspecto > 1;
  const a = acostado ? ACOSTADO : PARADO;
  const [cx, cz] = a.tesoros;
  const cy = alturaPiso(cx, cz) - HUNDE + a.tarima;
  const [, yl, zt] = TITULAR.en;
  const { solo, aire } = CABE;
  const pie = a.tarima + CARRETE;
  /** @type {Punto[]} */
  const inicio = [-1, 1].flatMap((s) => [
    /** @type {Punto} */ ([
      s * TITULAR.x * aire,
      yl + a.tarima + TITULAR.y,
      zt,
    ]),
    /** @type {Punto} */ ([s * solo.x, pie + solo.baja, 0]),
  ]);
  const { radio, alto } = SOL;
  /** @type {Punto[]} */
  const delSol = [-radio, radio].flatMap((r) => [
    /** @type {Punto} */ ([r, pie + alto, 0]),
    /** @type {Punto} */ ([0, pie + alto + r, 0]),
  ]);
  return {
    acostado,
    ladrillo: [cx, cy, cz],
    tesoros: [cx, cy + LADRILLO, cz],
    tarima: a.tarima,
    miradas: {
      cerrada: encuadra(libre, SUBE.menu, inicio, CABE.cerrada, 0),
      abierta: encuadra(libre, SUBE.taller, delSol, CABE.abierta, 0),
    },
  };
}
