// Dónde va cada cosa del menú y desde dónde se mira, según la pantalla: todo lo
// que se toca y el letrero tienen que caber.
import * as THREE from "three";
import { mezcla, rampa } from "../../base/num.js";
import { alturaPiso } from "../../fisica/mundo.js";
import { FOV } from "../mirador.js";
import { TITULAR } from "./cielo.js";
import { FUNDA } from "./funda.js";
import { LADRILLO, TARIMA } from "./repisa.js";
/** @import { Mirada } from "../mirador.js" */

/** @typedef {[number, number, number]} Punto */
/**
 * @typedef {object} Acomodo
 * @property {boolean} acostado
 * @property {Punto} base   el centro del frente de la caja de cerillos
 * @property {Punto} tesoros
 * @property {Punto} ladrillo
 * @property {Punto} escalon
 * @property {Punto[]} fichas
 * @property {number} tarima  lo que sube todo lo de atrás
 * @property {number} alza   lo que tu trompo sube al abrir la caja, y…
 * @property {number} crece  …lo que se acerca
 * @property {number} sube   lo que sube el letrero para no taparse
 * @property {number} ancho  lo que cabe a lo ancho, a la altura de la caja (cm)
 * @property {{ cerrada: Mirada, abierta: Mirada, reta: Mirada }} miradas  `reta`: con
 *   los cartones de cómo se juega colgados
 */

// Dos acomodos: parado y acostado. En cm; x a la derecha, z hacia quien mira.
const PARADO = {
  base: [0, 15.9],
  // De qué puntos del piso se toma la altura, y cuánto se hunde.
  apoya: [[0, 14]],
  asienta: -0.1,
  tesoros: [-7.1, -5.4],
  fichas: [
    [7.2, 3.5, -0.6],
    [7.4, 5.7, -4.2],
  ],
  escalon: [7.3, -0.3, -2.6],
  mira: { cerrada: 0.47, abierta: 0.66 },
  pega: { cerrada: 0.75, abierta: 1 },
  ancho: 17,
  tarima: TARIMA,
};
const ACOSTADO = {
  base: [12.2, 7],
  apoya: [
    [4.5, 0],
    [4.5, 14.5],
    [12, 7],
    [20, 0],
    [20, 14.5],
  ],
  asienta: 0.1,
  tesoros: [-10, 0.5],
  fichas: [
    [14.6, 11.4, -4],
    [19, 11.4, -4.4],
  ],
  escalon: [16.8, 5.6, -4.6],
  mira: { cerrada: 0.34, abierta: 0.74 },
  pega: { cerrada: 0, abierta: 0 },
  ancho: 34,
  tarima: 0,
};
// En la pantalla más ancha y en la más larga, de las paradas.
const LARGO = { desde: 0.5, hasta: 0.6, alza: [3.2, 2.2], crece: [0.22, 0] };
const DE_LADO = { alza: 0.4, crece: -0.16 };
const SUBE = 4.8;
const HUNDE = 0.2;
// Lo que tiene que caber, además del letrero y la caja.
const CABE = {
  trompo: { x: 4.6, y: [19.4, 19] },
  lados: { x: 7.6, z: 1, baja: 0.35 },
  // Abajo de la solapa cuelga el aviso del lugar.
  abierta: { x: [8.2, 8], z: 2.6, baja: 2, alto: 6 },
  // Lo que además cuelga en La reta, si se ofrece de a devis.
  cuelga: 2.9,
  aparte: [
    [-15.2, 0, 2],
    [-5, -0.2, 8],
  ],
  cerrada: [0.985, -0.97, 0.97],
  otra: [0.985, -0.96, 0.95],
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

/** `tapa`: lo que el teléfono tapa arriba y abajo, en partes del alto.
 * @type {(aspecto: number, tapa?: number[]) => Acomodo} */
export function acomoda(aspecto, [tapaArriba, tapaAbajo] = [0, 0]) {
  /** @type {(orilla: number[]) => number[]} */
  const libre = ([x, abajo, arriba]) => [
    x,
    abajo + 2 * tapaAbajo,
    arriba - 2 * tapaArriba,
  ];
  const acostado = aspecto > 1;
  const a = acostado ? ACOSTADO : PARADO;
  const largo = acostado
    ? 0
    : rampa(LARGO.hasta - aspecto, 0, LARGO.hasta - LARGO.desde);
  const { alza, crece } = LARGO;
  const piso = Math.max(...a.apoya.map(([x, z]) => alturaPiso(x, z)));
  /** @type {Punto} */
  const base = [a.base[0], piso + a.asienta, a.base[1]];
  const [cx, cz] = a.tesoros;
  const cy = alturaPiso(cx, cz) - HUNDE + a.tarima;
  const sube = SUBE * largo;
  const [x, y, z] = base;
  const [, yl, zt] = TITULAR.en;
  const yt = yl + a.tarima;
  /** @type {(alto: number) => Punto[]} */
  const letrero = (alto) =>
    [-1, 1].map((s) => [s * TITULAR.x, yt + TITULAR.y + alto, zt]);
  /** @type {(dx: number, dy: number, dz: number) => Punto[]} */
  const dos = (dx, dy, dz) => [-1, 1].map((s) => [x + s * dx, y + dy, z + dz]);
  const { trompo, lados, abierta: b } = CABE;
  const alto = trompo.y[acostado ? 1 : 0] + a.tarima;
  /** @type {(h: number) => Punto[]} */
  const suyo = (h) => [-1, 1].map((s) => [s * trompo.x, h, 0]);
  const aparte = /** @type {Punto[]} */ (acostado ? CABE.aparte : []);
  const cerrada = encuadra(
    aspecto,
    a.mira.cerrada,
    [
      ...letrero(0),
      ...dos(lados.x, -lados.baja, lados.z),
      ...dos(lados.x, 0, 0),
      ...aparte,
    ],
    libre(CABE.cerrada),
    a.pega.cerrada,
  );
  /** @type {(cuelga: number) => Mirada} */
  const abierta = (cuelga) =>
    encuadra(
      aspecto,
      a.mira.abierta,
      [
        ...suyo(alto),
        ...(acostado ? suyo(0) : letrero(sube)),
        ...dos(b.x[0], -b.baja - cuelga, b.z),
        [x + b.x[1], y + b.alto, z - FUNDA.d],
      ],
      libre(CABE.otra),
      a.pega.abierta,
    );
  /** @type {(p: number[]) => Punto} */
  const enPiso = ([px, py, pz]) => [px, alturaPiso(px, pz) + py + a.tarima, pz];
  return {
    acostado,
    base,
    ladrillo: [cx, cy, cz],
    tesoros: [cx, cy + LADRILLO, cz],
    escalon: enPiso(a.escalon),
    fichas: a.fichas.map(enPiso),
    alza: acostado ? DE_LADO.alza : mezcla(alza[1], alza[0], largo),
    crece: acostado ? DE_LADO.crece : mezcla(crece[1], crece[0], largo),
    sube,
    ancho: a.ancho,
    tarima: a.tarima,
    miradas: { cerrada, abierta: abierta(0), reta: abierta(CABE.cuelga) },
  };
}
